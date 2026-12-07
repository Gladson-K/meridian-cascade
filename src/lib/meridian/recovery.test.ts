import assert from "node:assert/strict";
import { test } from "node:test";
import { activeAlarms, runSeconds, step } from "./physics.ts";
import {
  cleanProductionEvents,
  percentile,
  proposeRecoveryLimit,
  recoveryStats,
} from "./recovery.ts";
import { armScenario, setDoor } from "./scenarios.ts";
import type { RecoveryEvent } from "./types.ts";

function event(durationS: number, mode: RecoveryEvent["mode"] = "production"): RecoveryEvent {
  return {
    id: `a-h-${durationS}`,
    doorId: "a-h",
    doorLabel: "Airlock / high-care",
    startedAtS: 0,
    endedAtS: durationS,
    durationS,
    openS: 6,
    mode,
    clean: mode === "production",
  };
}

test("percentile uses linear interpolation", () => {
  assert.equal(percentile([], 90), null);
  assert.equal(percentile([5], 90), 5);
  assert.equal(percentile([0, 10], 50), 5);
  assert.ok(Math.abs((percentile([40, 41, 42, 43, 44, 45, 46, 47, 48, 49], 90) ?? 0) - 48.1) < 1e-9);
});

test("ten known closes propose a p90 within 15% of the measured return", () => {
  const events = Array.from({ length: 10 }, (_, i) => event(40 + i));
  const proposal = proposeRecoveryLimit(events);
  assert.ok(proposal);
  assert.equal(proposal.sampleN, 10);
  assert.ok(Math.abs(proposal.p90 - 48.1) < 1e-9);
  assert.ok(Math.abs(proposal.p90 - 49) / 49 <= 0.15);
});

test("fewer than eight clean closes is not enough to propose", () => {
  const events = Array.from({ length: 7 }, (_, i) => event(40 + i));
  assert.equal(proposeRecoveryLimit(events), null);
});

test("a cleaning close does not enter the production sample", () => {
  const events = [...Array.from({ length: 10 }, () => event(40)), event(120, "cleaning")];
  assert.equal(cleanProductionEvents(events).length, 10);
  assert.equal(recoveryStats(events).overall.n, 10);
});

test("a door close records one clean recovery event", () => {
  let state = armScenario("nominal");
  state = runSeconds(step(setDoor(state, "a-h", true)), 6);
  state = runSeconds(step(setDoor(state, "a-h", false)), 10);

  assert.equal(state.recoveryEvents.length, 1);
  const [row] = state.recoveryEvents;
  assert.equal(row.mode, "production");
  assert.equal(row.clean, true);
  assert.ok(row.durationS > 0);
  assert.ok(row.openS >= 6);
});

test("an accepted tight limit makes recovery overdue; the default does not", () => {
  const base = armScenario("nominal");
  const tight = {
    ...base,
    recoveryPolicy: {
      ...base.recoveryPolicy,
      productionS: 1,
      source: "accepted" as const,
      acceptedAtIso: "2026-12-03T10:00:00.000Z",
      acceptedBy: "night engineer",
    },
  };
  const close = (state: typeof base) => {
    const open = runSeconds(step(setDoor(state, "a-h", true)), 6);
    return step(setDoor(open, "a-h", false));
  };

  const tightFirst = close(tight);
  assert.ok(activeAlarms(tightFirst).some((a) => a.rule === "recovery-a-h"));

  const tightDone = runSeconds(tightFirst, 6);
  assert.equal(tightDone.recoveryEvents.at(-1)?.clean, false);

  const defaultFirst = close(base);
  assert.ok(!activeAlarms(defaultFirst).some((a) => a.rule === "recovery-a-h"));
});
