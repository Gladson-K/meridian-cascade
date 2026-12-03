import { LIMITS } from "./limits.ts";
import type {
  CalibrationFit,
  CalibrationPoint,
  CalibrationRecord,
  ProbeId,
  SimState,
} from "./types.ts";

export const CALIBRATION_POINTS = LIMITS.calibrationPointsPa;
export const QUARANTINE_RESIDUAL_PA = LIMITS.calibrationResidualPa;

interface LinearFit {
  biasPa: number;
  span: number;
}

/** Ordinary least squares of measured = bias + span · set. */
export function fitLine(points: CalibrationPoint[]): LinearFit {
  const n = points.length;
  if (n === 0) return { biasPa: 0, span: 1 };
  const meanX = points.reduce((sum, p) => sum + p.setPa, 0) / n;
  const meanY = points.reduce((sum, p) => sum + p.measuredPa, 0) / n;
  let num = 0;
  let den = 0;
  for (const p of points) {
    num += (p.setPa - meanX) * (p.measuredPa - meanY);
    den += (p.setPa - meanX) ** 2;
  }
  const span = den === 0 ? 1 : num / den;
  const biasPa = meanY - span * meanX;
  return { biasPa, span };
}

export function fitProbe(points: CalibrationPoint[]): CalibrationFit {
  const { biasPa, span } = fitLine(points);
  // Pass/fail is against the hand pump, not against the best-fit line: a probe
  // that reads 10 Pa high at every stop must be quarantined, not calibrated away.
  const residualsPa = points.map((p) => Math.abs(p.measuredPa - p.setPa));
  const maxResidualPa = residualsPa.length === 0 ? 0 : Math.max(...residualsPa);
  const status = maxResidualPa > QUARANTINE_RESIDUAL_PA ? "quarantined" : "valid";
  return { biasPa, span, residualsPa, maxResidualPa, status };
}

export function makeCertificate(
  probeId: ProbeId,
  points: CalibrationPoint[],
  by: string,
  atIso = new Date().toISOString(),
): CalibrationRecord {
  const fit = fitProbe(points);
  const stamp = atIso.replace(/[-:.TZ]/g, "").slice(0, 14);
  return {
    probeId,
    points: points.map((p) => ({ ...p })),
    certificateId: `CAL-${probeId.toUpperCase()}-${stamp}`,
    calibratedAtIso: atIso,
    by: by.trim() || "unattributed",
    ...fit,
  };
}

/**
 * What the probe would report during the pump test. The demonstration model
 * carries the as-found bias in the plant state, so the wizard can be re-run
 * without inventing readings.
 */
export function simulatedPoints(state: SimState, probeId: ProbeId): CalibrationPoint[] {
  const bias = probeId === "primary" ? state.zones.highcare.biasPa : state.witnessBiasPa;
  const spanError = 1;
  return CALIBRATION_POINTS.map((setPa) => ({
    setPa,
    measuredPa: round1(setPa * spanError + bias),
  }));
}

/**
 * Apply a valid certificate to a raw reading: true = (measured − bias) / span.
 * A quarantined probe is left uncorrected and is blocked by the rules instead.
 */
export function correctPressure(rawPa: number, record: CalibrationRecord | null): number {
  if (!record || record.status !== "valid") return rawPa;
  if (!Number.isFinite(record.span) || Math.abs(record.span) < 1e-6) return rawPa;
  return (rawPa - record.biasPa) / record.span;
}

export function isQuarantined(record: CalibrationRecord | null): boolean {
  return record?.status === "quarantined";
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}
