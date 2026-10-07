import { NextRequest, NextResponse } from "next/server";
import { estimateShipment, LANES, type QuoteInput } from "@/lib/quote";
import type { CargoType, FreightMode } from "@/lib/freight";

const MODES: FreightMode[] = ["sea", "air", "road"];
const CARGO_TYPES: CargoType[] = ["general", "personalEffects", "vehicle", "perishable", "hazardous"];

function isFreightMode(value: unknown): value is FreightMode {
  return typeof value === "string" && (MODES as string[]).includes(value);
}

function isCargoType(value: unknown): value is CargoType {
  return typeof value === "string" && (CARGO_TYPES as string[]).includes(value);
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: { field: "body", message: "Request body must be JSON." } }, { status: 400 });
  }

  const { laneId, mode, cargoType, weightKg, volumeCbm } = body;

  if (typeof laneId !== "string" || !LANES.some((lane) => lane.id === laneId)) {
    return NextResponse.json(
      { error: { field: "laneId", message: "laneId must match a known destination." } },
      { status: 400 },
    );
  }
  if (!isFreightMode(mode)) {
    return NextResponse.json({ error: { field: "mode", message: "mode must be sea, air, or road." } }, { status: 400 });
  }
  if (!isCargoType(cargoType)) {
    return NextResponse.json({ error: { field: "cargoType", message: "Unrecognised cargo type." } }, { status: 400 });
  }
  if (weightKg !== undefined && typeof weightKg !== "number") {
    return NextResponse.json({ error: { field: "weightKg", message: "weightKg must be a number." } }, { status: 400 });
  }
  if (volumeCbm !== undefined && typeof volumeCbm !== "number") {
    return NextResponse.json({ error: { field: "volumeCbm", message: "volumeCbm must be a number." } }, { status: 400 });
  }

  const input: QuoteInput = { laneId, mode, cargoType, weightKg, volumeCbm };
  const result = estimateShipment(input);

  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: 422 });
  }

  return NextResponse.json({ result });
}
