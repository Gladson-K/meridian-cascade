import assert from "node:assert/strict";
import { test } from "node:test";
import {
  correctPressure,
  fitProbe,
  makeCertificate,
  simulatedPoints,
} from "./calibration.ts";
import { activeAlarms, runSeconds } from "./physics.ts";
import { armScenario } from "./scenarios.ts";
import type { CalibrationPoint, CalibrationRecord } from "./types.ts";

const AT = "2026-12-03T10:00:00.000Z";

function offsetPoints(offsetPa: number): CalibrationPoint[] {
  return [0, 15, 30, 45].map((setPa) => ({ setPa, measuredPa: setPa + offsetPa }));
}

function certificate(probeId: "primary" | "witness", points: CalibrationPoint[]): CalibrationRecord {
  return makeCertificate(probeId, points, "night engineer", AT);
}

test("a probe offset by 10 Pa fails the certificate", () => {
  const fit = fitProbe(offsetPoints(10));
  assert.equal(fit.status, "quarantined");
  assert.ok(fit.maxResidualPa > 2);
  assert.ok(Math.abs(fit.biasPa - 10) < 1e-9);
  assert.ok(Math.abs(fit.span - 1) < 1e-9);
});

test("a probe within 1 Pa passes", () => {
  const fit = fitProbe(offsetPoints(1));
  assert.equal(fit.status, "valid");
  assert.ok(fit.maxResidualPa <= 2);
});

test("certificate carries probe, person, date and a stable id", () => {
  const record = certificate("primary", offsetPoints(1));
  assert.equal(record.probeId, "primary");
  assert.equal(record.by, "night engineer");
  assert.equal(record.calibratedAtIso, AT);
  assert.match(record.certificateId, /^CAL-PRIMARY-20261203100000$/);
});

test("valid bias is removed from the raw reading", () => {
  const record = certificate("primary", offsetPoints(1));
  assert.equal(record.status, "valid");
  assert.equal(correctPressure(46, record), 45);
});

test("a quarantined witness is blocked, never averaged into a split alarm", () => {
  const state = armScenario("probe-drift");
  const record = certificate("witness", simulatedPoints(state, "witness"));
  assert.equal(record.status, "quarantined");

  const next = runSeconds(
    { ...state, calibration: { ...state.calibration, witness: record } },
    30,
  );
  const rules = activeAlarms(next).map((alarm) => alarm.rule);
  assert.ok(rules.includes("probe-quarantined"));
  assert.ok(!rules.includes("sensor-split"));
});

test("a valid certificate on a close witness keeps the split quiet", () => {
  const state = { ...armScenario("nominal"), witnessBiasPa: 1, witnessRawPa: 45.4, witnessReportedPa: 45.4 };
  const correction = certificate("witness", offsetPoints(1));
  assert.equal(correction.status, "valid");

  const next = runSeconds(
    { ...state, calibration: { ...state.calibration, witness: correction } },
    30,
  );
  const rules = activeAlarms(next).map((alarm) => alarm.rule);
  assert.ok(!rules.includes("sensor-split"));
  assert.ok(!rules.includes("probe-quarantined"));
  assert.ok(Math.abs(next.witnessReportedPa - next.zones.highcare.reportedPa) < 2);
});

test("quarantining the primary also blocks the split and raises the alarm", () => {
  const state = armScenario("probe-drift");
  const primary = certificate("primary", offsetPoints(9));

  const next = runSeconds(
    { ...state, calibration: { ...state.calibration, primary } },
    30,
  );
  const rules = activeAlarms(next).map((alarm) => alarm.rule);
  assert.ok(rules.includes("probe-quarantined"));
  assert.ok(!rules.includes("sensor-split"));
});
