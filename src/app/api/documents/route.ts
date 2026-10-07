import { NextRequest, NextResponse } from "next/server";
import { getRequiredDocuments } from "@/lib/documents";
import type { CargoType, FreightMode, ShipmentDirection } from "@/lib/freight";

const DIRECTIONS: ShipmentDirection[] = ["import", "export"];
const MODES: FreightMode[] = ["sea", "air", "road"];
const CARGO_TYPES: CargoType[] = ["general", "personalEffects", "vehicle", "perishable", "hazardous"];

function isDirection(value: unknown): value is ShipmentDirection {
  return typeof value === "string" && (DIRECTIONS as string[]).includes(value);
}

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

  const { direction, mode, cargoType } = body;

  if (!isDirection(direction)) {
    return NextResponse.json(
      { error: { field: "direction", message: "direction must be import or export." } },
      { status: 400 },
    );
  }
  if (!isFreightMode(mode)) {
    return NextResponse.json({ error: { field: "mode", message: "mode must be sea, air, or road." } }, { status: 400 });
  }
  if (!isCargoType(cargoType)) {
    return NextResponse.json({ error: { field: "cargoType", message: "Unrecognised cargo type." } }, { status: 400 });
  }

  const result = getRequiredDocuments({ direction, mode, cargoType });
  return NextResponse.json({ result });
}
