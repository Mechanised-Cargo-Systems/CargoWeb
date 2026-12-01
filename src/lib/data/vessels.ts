import { unstable_cache } from "next/cache";
import WebSocket from "ws";
import { errorOutcome, freshOutcome, type FetchOutcome } from "./types";

/**
 * Live vessel positions near Tanzania's three commercial ports, via the
 * aisstream.io free WebSocket feed. We subscribe to small bounding boxes
 * around each port, collect position reports for a short window, close the
 * socket, then cache the snapshot for 5 minutes so repeat requests don't
 * re-open the stream.
 *
 * Why the short-collect pattern: AIS messages trickle in continuously, but
 * each vessel re-broadcasts its position every few minutes. 6-8 seconds is
 * enough to catch most vessels actively in or near a port; it also fits
 * inside Vercel's serverless time budget with headroom. Anything we miss
 * this round gets picked up on the next revalidation.
 */

// Bounding boxes: [SW corner, NE corner] as [lat, lon]. Generous enough to
// cover the anchorage + fairway, tight enough to not drown in open-sea noise.
// Format matches aisstream.io's wire protocol.
const BOUNDING_BOXES = {
  dar: [
    [-7.1, 39.15],
    [-6.6, 39.65],
  ],
  tanga: [
    [-5.2, 38.95],
    [-4.95, 39.25],
  ],
  mtwara: [
    [-10.35, 40.1],
    [-10.1, 40.35],
  ],
} as const;

const AIS_URL = "wss://stream.aisstream.io/v0/stream";
const COLLECT_MS = 4_000;
// Short-circuit the collection window once we've seen this many distinct
// vessels — well past the "busy" congestion threshold, so a genuinely busy
// port doesn't make the widget wait out the full window.
const EARLY_EXIT_AT = 15;

export interface VesselReport {
  mmsi: number;
  name: string | null;
  latitude: number;
  longitude: number;
  shipType: number | null;
}

export interface VesselSnapshot {
  dar: VesselReport[];
  tanga: VesselReport[];
  mtwara: VesselReport[];
}

/** Reasonable classification of AIS ship-type codes into cargo-ish vs other. */
export function isCargoLike(shipType: number | null): boolean {
  if (shipType === null) return false;
  // Cargo (70-79), tanker (80-89), reefer tends to be cargo (79).
  // See ITU-R M.1371-5 for the full table.
  return (shipType >= 70 && shipType <= 89) || shipType === 60; // + container ships sometimes coded 60
}

/**
 * Congestion thresholds for the Dar port congestion pill. Shared between
 * PortStatusWidget and ChipStrip so a tweak in one place rolls to both; the
 * two widgets would otherwise contradict each other (one "busy", one
 * "moderate") on the same vessel count.
 */
export const CONGESTION_AMBER_AT = 5;
export const CONGESTION_RED_AT = 9;

export type CongestionLevel = "clear" | "moderate" | "busy";

export function classifyCongestion(cargoCount: number): CongestionLevel {
  if (cargoCount >= CONGESTION_RED_AT) return "busy";
  if (cargoCount >= CONGESTION_AMBER_AT) return "moderate";
  return "clear";
}

/**
 * Open the AIS stream, listen for `COLLECT_MS`, return what arrived. Never
 * throws — all failure modes resolve to an errorOutcome so the UI only has
 * one error branch to render.
 */
async function collectSnapshot(apiKey: string): Promise<FetchOutcome<VesselSnapshot>> {
  const seen = new Map<number, { report: VesselReport; port: keyof typeof BOUNDING_BOXES }>();

  const inside = (lat: number, lon: number): keyof typeof BOUNDING_BOXES | null => {
    for (const port of Object.keys(BOUNDING_BOXES) as Array<keyof typeof BOUNDING_BOXES>) {
      const [[swLat, swLon], [neLat, neLon]] = BOUNDING_BOXES[port];
      if (lat >= swLat && lat <= neLat && lon >= swLon && lon <= neLon) return port;
    }
    return null;
  };

  return new Promise<FetchOutcome<VesselSnapshot>>((resolve) => {
    let settled = false;
    let socket: WebSocket | null = null;
    const finish = (outcome: FetchOutcome<VesselSnapshot>) => {
      if (settled) return;
      settled = true;
      try {
        socket?.close();
      } catch {
        // socket may already be closing — not a failure case to surface.
      }
      resolve(outcome);
    };

    const timer = setTimeout(() => {
      // Collection window elapsed — build the snapshot from what we have.
      const snapshot: VesselSnapshot = { dar: [], tanga: [], mtwara: [] };
      for (const { report, port } of seen.values()) {
        snapshot[port].push(report);
      }
      finish(freshOutcome(snapshot));
    }, COLLECT_MS);

    try {
      socket = new WebSocket(AIS_URL);
    } catch (error) {
      clearTimeout(timer);
      console.error("[vessels] WebSocket construction failed:", error);
      return finish(errorOutcome("Vessel feed unreachable."));
    }

    socket.on("open", () => {
      try {
        socket?.send(
          JSON.stringify({
            APIKey: apiKey,
            BoundingBoxes: [BOUNDING_BOXES.dar, BOUNDING_BOXES.tanga, BOUNDING_BOXES.mtwara],
            FilterMessageTypes: ["PositionReport", "ShipStaticData"],
          }),
        );
      } catch (error) {
        console.error("[vessels] subscribe send failed:", error);
        clearTimeout(timer);
        finish(errorOutcome("Couldn't subscribe to the vessel feed."));
      }
    });

    // Position reports stream in continuously; we accumulate by MMSI so we
    // record one per vessel even when AIS re-broadcasts them.
    socket.on("message", (raw) => {
      try {
        const payload = JSON.parse(raw.toString()) as {
          MessageType?: string;
          MetaData?: { MMSI?: number; ShipName?: string; latitude?: number; longitude?: number };
          Message?: { PositionReport?: { Latitude?: number; Longitude?: number }; ShipStaticData?: { Type?: number } };
        };
        const mmsi = payload.MetaData?.MMSI;
        const lat = payload.MetaData?.latitude ?? payload.Message?.PositionReport?.Latitude;
        const lon = payload.MetaData?.longitude ?? payload.Message?.PositionReport?.Longitude;
        if (typeof mmsi !== "number" || typeof lat !== "number" || typeof lon !== "number") return;
        const port = inside(lat, lon);
        if (!port) return;
        const shipType = payload.Message?.ShipStaticData?.Type ?? null;
        const existing = seen.get(mmsi);
        const report: VesselReport = {
          mmsi,
          name: (payload.MetaData?.ShipName ?? existing?.report.name ?? null)?.toString().trim() || null,
          latitude: lat,
          longitude: lon,
          shipType: shipType ?? existing?.report.shipType ?? null,
        };
        seen.set(mmsi, { report, port });

        // Enough vessels to classify congestion with margin — settle now
        // instead of waiting out the rest of the window.
        if (seen.size >= EARLY_EXIT_AT) {
          clearTimeout(timer);
          const snapshot: VesselSnapshot = { dar: [], tanga: [], mtwara: [] };
          for (const { report: r, port: p } of seen.values()) snapshot[p].push(r);
          finish(freshOutcome(snapshot));
        }
      } catch {
        // malformed frames happen; just drop them silently.
      }
    });

    socket.on("error", (error) => {
      const message = error instanceof Error ? error.message : String(error);
      // "Closed before established" fires when our collection timer closes
      // the socket mid-handshake because AIS Stream was slow to accept.
      // Non-fatal — settle silently so the log doesn't spam every refresh.
      if (!/closed before the connection was established/i.test(message)) {
        console.error("[vessels] socket error:", error);
      }
      clearTimeout(timer);
      finish(errorOutcome("Vessel feed error."));
    });
  });
}

/**
 * Cached vessel snapshot — 5-minute TTL, tagged "vessels" so an admin tool
 * can invalidate it via revalidateTag when one lands.
 */
export const getVessels = unstable_cache(
  async (): Promise<FetchOutcome<VesselSnapshot>> => {
    const key = process.env.AISSTREAM_API_KEY;
    if (!key) {
      return errorOutcome("Vessel feed not configured yet.");
    }
    try {
      return await collectSnapshot(key);
    } catch (error) {
      console.error("[vessels] unexpected:", error);
      return errorOutcome("Vessel feed error.");
    }
  },
  ["vessels-v1"],
  { revalidate: 300, tags: ["vessels"] },
);
