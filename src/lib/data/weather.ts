import { errorOutcome, freshOutcome, type FetchOutcome } from "./types";

/**
 * Weather at waypoints along the Tanzania logistics corridor. Open-Meteo is
 * fully free, no API key, generous rate limits (~10k/day). We ask for the
 * current conditions plus a three-day daily high/low summary at each
 * waypoint so the widget can show "today + a glance at the next couple of
 * days" without spamming the API per view.
 */

export interface WeatherPoint {
  name: string;
  latitude: number;
  longitude: number;
  /** Degrees Celsius, rounded. */
  temperature: number;
  /** WMO weather code — translated into the short label below. */
  conditionCode: number;
  conditionLabel: string;
  /** Three-day outlook: today + 2. */
  daily: Array<{ dateISO: string; min: number; max: number; conditionCode: number }>;
}

// Headline waypoints — Dar first (where MCS is), then the northern corridor
// out to the borders. Each corresponds to a town cargo passes through.
const WAYPOINTS: Array<Pick<WeatherPoint, "name" | "latitude" | "longitude">> = [
  { name: "Dar es Salaam", latitude: -6.792, longitude: 39.208 },
  { name: "Morogoro", latitude: -6.823, longitude: 37.661 },
  { name: "Dodoma", latitude: -6.173, longitude: 35.742 },
  { name: "Mbeya", latitude: -8.909, longitude: 33.459 },
];

/**
 * WMO weather code → short English label. Covers the codes we actually see
 * in East Africa; anything unmatched falls back to a generic descriptor so
 * the label never comes back empty.
 */
function labelFor(code: number): string {
  if (code === 0) return "Clear";
  if (code === 1 || code === 2) return "Mostly clear";
  if (code === 3) return "Overcast";
  if (code >= 45 && code <= 48) return "Foggy";
  if (code >= 51 && code <= 57) return "Drizzle";
  if (code >= 61 && code <= 67) return "Rain";
  if (code >= 71 && code <= 77) return "Snow";
  if (code >= 80 && code <= 82) return "Showers";
  if (code >= 95 && code <= 99) return "Thunderstorm";
  return "Mixed";
}

interface OpenMeteoResponse {
  current?: {
    temperature_2m?: number;
    weather_code?: number;
  };
  daily?: {
    time?: string[];
    temperature_2m_max?: number[];
    temperature_2m_min?: number[];
    weather_code?: number[];
  };
}

async function fetchPoint(point: Pick<WeatherPoint, "name" | "latitude" | "longitude">): Promise<WeatherPoint | null> {
  const params = new URLSearchParams({
    latitude: String(point.latitude),
    longitude: String(point.longitude),
    current: "temperature_2m,weather_code",
    daily: "temperature_2m_max,temperature_2m_min,weather_code",
    forecast_days: "3",
    timezone: "Africa/Dar_es_Salaam",
  });
  try {
    const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`, {
      signal: AbortSignal.timeout(5_000),
      // Half an hour is plenty — Open-Meteo updates hourly and we only
      // display current + daily, which barely shifts within 30 minutes.
      next: { revalidate: 1800 },
    });
    if (!res.ok) return null;
    const body = (await res.json()) as OpenMeteoResponse;
    const temp = body.current?.temperature_2m;
    const code = body.current?.weather_code;
    if (typeof temp !== "number" || typeof code !== "number") return null;
    const daily = (body.daily?.time ?? []).map((dateISO, i) => ({
      dateISO,
      min: Math.round(body.daily?.temperature_2m_min?.[i] ?? 0),
      max: Math.round(body.daily?.temperature_2m_max?.[i] ?? 0),
      conditionCode: body.daily?.weather_code?.[i] ?? 0,
    }));
    return {
      ...point,
      temperature: Math.round(temp),
      conditionCode: code,
      conditionLabel: labelFor(code),
      daily,
    };
  } catch {
    return null;
  }
}

export async function getWeather(): Promise<FetchOutcome<WeatherPoint[]>> {
  const results = await Promise.all(WAYPOINTS.map(fetchPoint));
  const points = results.filter((p): p is WeatherPoint => p !== null);
  if (points.length === 0) {
    return errorOutcome("Couldn't reach the weather service.");
  }
  return freshOutcome(points);
}
