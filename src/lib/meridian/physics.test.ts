import assert from "node:assert/strict";
import test from "node:test";
import { buildDossier } from "./dossier.ts";
import { activeAlarms, createInitialState, dewPointC, runSeconds, step } from "./physics.ts";
import { armScenario, toggleDoor } from "./scenarios.ts";

test("dew point at 20°C / 50% RH is near 9°C", () => {
  const dew = dewPointC(20, 50);
  assert.ok(dew > 8.5 && dew < 10.5, `dew ${dew}`);
});

test("nominal cascade holds for three minutes", () => {
  const end = runSeconds(armScenario("nominal"), 180);
  const z = end.zones;
  assert.ok(z.gown.reportedPa > z.corridor.reportedPa + 6, `gown-corridor ${z.gown.reportedPa - z.corridor.reportedPa}`);
  assert.ok(z.airlock.reportedPa > z.gown.reportedPa + 6, `air-gown ${z.airlock.reportedPa - z.gown.reportedPa}`);
  assert.ok(z.highcare.reportedPa > z.airlock.reportedPa + 6, `hc-air ${z.highcare.reportedPa - z.airlock.reportedPa}`);
  assert.equal(
    activeAlarms(end).some((a) => a.severity === "critical"),
    false,
  );
  assert.equal(end.interlock, "PERMIT");
});

test("both airlock doors raise a critical and inhibit", () => {
  const end = runSeconds(armScenario("dual-door"), 12);
  const alarm = activeAlarms(end).find((a) => a.rule === "dual-door");
  assert.ok(alarm, "expected dual-door");
  assert.equal(alarm!.severity, "critical");
  assert.equal(end.interlock, "INHIBIT");
});

test("supply starve reverses the cascade", () => {
  const end = runSeconds(armScenario("supply-starve"), 40);
  const alarm = activeAlarms(end).find((a) => a.rule === "reversal");
  assert.ok(alarm, `no reversal; hc ${end.zones.highcare.reportedPa.toFixed(1)} air ${end.zones.airlock.reportedPa.toFixed(1)}`);
  assert.equal(end.interlock, "INHIBIT");
});

test("end-of-life HEPA is visible before the room is lost", () => {
  const end = runSeconds(armScenario("filter-load"), 5);
  assert.ok(activeAlarms(end).some((a) => a.rule === "filter-load"));
  assert.ok(end.hepaDpPa > 400);
});

test("a drifted witness is not averaged away", () => {
  const end = runSeconds(armScenario("probe-drift"), 20);
  assert.ok(activeAlarms(end).some((a) => a.rule === "sensor-split"));
});

test("a silent witness breaks the record", () => {
  const end = runSeconds(armScenario("witness-dark"), 15);
  assert.ok(activeAlarms(end).some((a) => a.rule === "witness-silent"));
});

test("a propped gown door in monsoon weather wets gowning", () => {
  const end = runSeconds(armScenario("monsoon"), 80);
  assert.ok(
    end.zones.gown.rh > 58 || activeAlarms(end).some((a) => a.rule === "wet-gown"),
    `gown rh ${end.zones.gown.rh}`,
  );
});

test("an ajar high-care door latches dwell", () => {
  const end = runSeconds(armScenario("door-ajar"), 50);
  assert.ok(activeAlarms(end).some((a) => a.rule === "dwell-a-h"));
});

test("closing a long-open door arms recovery", () => {
  let state = runSeconds(armScenario("door-ajar"), 30);
  state = toggleDoor(state, "a-h");
  state = step(state);
  assert.equal(state.timers.recovering["a-h"], true);
});

test("dossier names the plant and a live alarm", () => {
  const state = runSeconds(armScenario("dual-door"), 8);
  const text = buildDossier(
    state,
    [
      {
        id: "e1",
        rule: "dual-door",
        severity: "critical",
        title: "Both airlock doors open",
        detail: "test",
        openedAtS: 3,
        closedAtS: null,
        acked: false,
      },
    ],
    2,
    10,
  );
  assert.match(text, /Kaveri High-Care/);
  assert.match(text, /INHIBIT/);
  assert.match(text, /Both airlock doors open/);
  assert.match(text, /not a batch-release/);
});

test("initial state is deterministic", () => {
  const a = createInitialState();
  const b = createInitialState();
  assert.equal(a.zones.highcare.pressurePa, b.zones.highcare.pressurePa);
  assert.equal(step(a).zones.highcare.reportedPa, step(b).zones.highcare.reportedPa);
});
