import { NextRequest, NextResponse } from "next/server";
import { getRequiredDocuments } from "@/lib/documents";
import { FREIGHT_MODES, CARGO_TYPES, SHIPMENT_DIRECTIONS } from "@/lib/freight";
import { isOneOf, fieldError, readJsonBody } from "@/lib/apiValidation";

export async function POST(request: NextRequest) {
  const body = await readJsonBody(request);
  if (!body) {
    return fieldError("body", "Request body must be JSON.", 400);
  }

  const { direction, mode, cargoType } = body;

  if (!isOneOf(direction, SHIPMENT_DIRECTIONS)) {
    return fieldError("direction", "direction must be import or export.", 400);
  }
  if (!isOneOf(mode, FREIGHT_MODES)) {
    return fieldError("mode", "mode must be sea, air, or road.", 400);
  }
  if (!isOneOf(cargoType, CARGO_TYPES)) {
    return fieldError("cargoType", "Unrecognised cargo type.", 400);
  }

  const result = getRequiredDocuments({ direction, mode, cargoType });
  return NextResponse.json({ result });
}
