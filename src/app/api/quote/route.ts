import { NextRequest, NextResponse } from "next/server";
import { estimateShipment, LANES, DUTY_BANDS, type DutyBand, type QuoteInput } from "@/lib/quote";
import { FREIGHT_MODES, CARGO_TYPES } from "@/lib/freight";
import { isOneOf, finiteNumber, fieldError, readJsonBody } from "@/lib/apiValidation";

export async function POST(request: NextRequest) {
  const body = await readJsonBody(request);
  if (!body) {
    return fieldError("body", "Request body must be JSON.", 400);
  }

  const { laneId, mode, cargoType } = body;

  if (typeof laneId !== "string" || !LANES.some((lane) => lane.id === laneId)) {
    return fieldError("laneId", "laneId must match a known destination.", 400);
  }
  if (!isOneOf(mode, FREIGHT_MODES)) {
    return fieldError("mode", "mode must be sea, air, or road.", 400);
  }
  if (!isOneOf(cargoType, CARGO_TYPES)) {
    return fieldError("cargoType", "Unrecognised cargo type.", 400);
  }

  // finiteNumber rejects NaN and Infinity, which both pass a typeof check.
  const weightKg = finiteNumber(body.weightKg);
  const volumeCbm = finiteNumber(body.volumeCbm);
  if (body.weightKg !== undefined && weightKg === undefined) {
    return fieldError("weightKg", "weightKg must be a number.", 400);
  }
  if (body.volumeCbm !== undefined && volumeCbm === undefined) {
    return fieldError("volumeCbm", "volumeCbm must be a number.", 400);
  }
  const cargoValueUsd = finiteNumber(body.cargoValueUsd);
  if (body.cargoValueUsd !== undefined && cargoValueUsd === undefined) {
    return fieldError("cargoValueUsd", "cargoValueUsd must be a number.", 400);
  }
  const dutyBand = finiteNumber(body.dutyBand);
  if (body.dutyBand !== undefined && !DUTY_BANDS.some((band) => band.value === dutyBand)) {
    return fieldError("dutyBand", "dutyBand must be 0, 10, 25, or 35.", 400);
  }

  const input: QuoteInput = {
    laneId,
    mode,
    cargoType,
    weightKg,
    volumeCbm,
    cargoValueUsd,
    dutyBand: dutyBand as DutyBand | undefined,
  };
  const result = estimateShipment(input);

  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: 422 });
  }

  return NextResponse.json({ result });
}
