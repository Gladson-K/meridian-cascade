import { fitProbe, simulatedPoints } from "./calibration.ts";
import { activeAlarms, runSeconds } from "./physics.ts";
import { proposeRecoveryLimit, recoveryStats, scriptRecoveryCloses } from "./recovery.ts";
import { armScenario, setDoor, toggleDoor } from "./scenarios.ts";
import { step } from "./physics.ts";

export interface Challenge {
  id: string;
  title: string;
  pass: boolean;
  detail: string;
}

/** Same challenges the automated suite runs. Safe to call from the lab button. */
export function runAcceptance(): Challenge[] {
  const out: Challenge[] = [];

  const nominal = runSeconds(armScenario("nominal"), 180);
  const z = nominal.zones;
  const ordered =
    z.gown.reportedPa > z.corridor.reportedPa + 6 &&
    z.airlock.reportedPa > z.gown.reportedPa + 6 &&
    z.highcare.reportedPa > z.airlock.reportedPa + 6 &&
    !activeAlarms(nominal).some((a) => a.severity === "critical");
  out.push({
    id: "nominal",
    title: "Quiet hold",
    pass: ordered,
    detail: `C ${z.corridor.reportedPa.toFixed(1)} · G ${z.gown.reportedPa.toFixed(1)} · A ${z.airlock.reportedPa.toFixed(1)} · H ${z.highcare.reportedPa.toFixed(1)} Pa`,
  });

  const dual = runSeconds(armScenario("dual-door"), 12);
  out.push({
    id: "dual-door",
    title: "Both airlock doors",
    pass: activeAlarms(dual).some((a) => a.rule === "dual-door") && dual.interlock === "INHIBIT",
    detail: `Relay ${dual.interlock}`,
  });

  const starve = runSeconds(armScenario("supply-starve"), 40);
  out.push({
    id: "supply-starve",
    title: "Supply starve",
    pass: activeAlarms(starve).some((a) => a.rule === "reversal"),
    detail: `High-care ${starve.zones.highcare.reportedPa.toFixed(1)} Pa vs airlock ${starve.zones.airlock.reportedPa.toFixed(1)} Pa`,
  });

  const filter = runSeconds(armScenario("filter-load"), 5);
  out.push({
    id: "filter-load",
    title: "Loaded HEPA",
    pass: activeAlarms(filter).some((a) => a.rule === "filter-load"),
    detail: `F1 ${filter.hepaDpPa.toFixed(0)} Pa`,
  });

  const drift = runSeconds(armScenario("probe-drift"), 20);
  out.push({
    id: "probe-drift",
    title: "Witness drift",
    pass: activeAlarms(drift).some((a) => a.rule === "sensor-split"),
    detail: `Primary ${drift.zones.highcare.reportedPa.toFixed(1)} · witness ${drift.witnessReportedPa.toFixed(1)} Pa`,
  });

  const dark = runSeconds(armScenario("witness-dark"), 15);
  out.push({
    id: "witness-dark",
    title: "Witness silence",
    pass: activeAlarms(dark).some((a) => a.rule === "witness-silent"),
    detail: dark.witnessOnline ? "Online" : "Silent",
  });

  const wet = runSeconds(armScenario("monsoon"), 80);
  out.push({
    id: "monsoon",
    title: "Wet gowning",
    pass: wet.zones.gown.rh > 58 || activeAlarms(wet).some((a) => a.rule === "wet-gown"),
    detail: `Gown ${wet.zones.gown.rh.toFixed(0)}% RH`,
  });

  const cleanFit = fitProbe(simulatedPoints(armScenario("nominal"), "witness"));
  out.push({
    id: "calibration-pass",
    title: "Calibration inside tolerance",
    pass: cleanFit.status === "valid" && cleanFit.maxResidualPa <= 2,
    detail: `Residual ${cleanFit.maxResidualPa.toFixed(1)} Pa · bias ${cleanFit.biasPa.toFixed(1)} Pa`,
  });

  const badFit = fitProbe(simulatedPoints(armScenario("probe-drift"), "witness"));
  out.push({
    id: "calibration-quarantine",
    title: "Calibration quarantine",
    pass: badFit.status === "quarantined" && badFit.maxResidualPa > 2,
    detail: `Residual ${badFit.maxResidualPa.toFixed(1)} Pa · probe blocked, not averaged`,
  });

  const closes = scriptRecoveryCloses(armScenario("nominal"), "a-h", 10);
  const closeStats = recoveryStats(closes.recoveryEvents);
  const proposal = proposeRecoveryLimit(closes.recoveryEvents);
  const tight =
    closeStats.overall.p50 != null &&
    closeStats.overall.p90 != null &&
    Math.abs(closeStats.overall.p90 - closeStats.overall.p50) /
      Math.max(1, closeStats.overall.p50) <=
      0.15;
  out.push({
    id: "recovery-p90",
    title: "Ten clean closes",
    pass: closeStats.overall.n >= 10 && proposal != null && tight,
    detail: `n ${closeStats.overall.n} · p50 ${fmt(closeStats.overall.p50)} s · p90 ${fmt(closeStats.overall.p90)} s · propose ${proposal ? proposal.suggestedS : "—"} s`,
  });

  const cleaning = { ...closes, mode: "cleaning" as const };
  const cleaningClose = runSeconds(step(setDoor(cleaning, "a-h", true)), 6);
  const cleaningDone = runSeconds(step(setDoor(cleaningClose, "a-h", false)), 150);
  const productionN = recoveryStats(cleaningDone.recoveryEvents).overall.n;
  out.push({
    id: "recovery-cleaning",
    title: "Cleaning close stays out",
    pass: productionN === closeStats.overall.n,
    detail: `production samples still ${productionN} after a cleaning close`,
  });

  const stuck = runSeconds(armScenario("relay-stuck"), 10);
  out.push({
    id: "relay-stuck",
    title: "Relay feedback disagrees",
    pass:
      activeAlarms(stuck).some((a) => a.rule === "relay-disagree") &&
      stuck.interlock === "INHIBIT" &&
      stuck.interlockState.feedback === "PERMIT",
    detail: `cmd ${stuck.interlock} · fb ${stuck.interlockState.feedback}`,
  });

  const pulled = runSeconds(armScenario("gateway-pulled"), 6);
  out.push({
    id: "gateway-pulled",
    title: "Lost heartbeat fails safe",
    pass:
      pulled.interlock === "INHIBIT" &&
      activeAlarms(pulled).some((a) => a.rule === "heartbeat-lost"),
    detail: `heartbeat ${Math.round(pulled.interlockState.heartbeatAgeS)} s · ${pulled.interlock}`,
  });

  const bypass = runSeconds(armScenario("bypass"), 2);
  out.push({
    id: "bypass-audited",
    title: "Bypass is audited",
    pass:
      bypass.interlockState.bypass?.reason === "Commissioning walk" &&
      !!bypass.interlockState.bypass?.by &&
      bypass.interlockState.bypass.expiresAtS > bypass.t,
    detail: bypass.interlockState.bypass
      ? `${bypass.interlockState.bypass.by} · ${bypass.interlockState.bypass.reason}`
      : "no bypass",
  });

  let ajar = runSeconds(armScenario("door-ajar"), 50);
  const dwell = activeAlarms(ajar).some((a) => a.rule === "dwell-a-h");
  ajar = step(toggleDoor(ajar, "a-h"));
  out.push({
    id: "door-ajar",
    title: "Door dwell, then recovery",
    pass: dwell && ajar.timers.recovering["a-h"] === true,
    detail: dwell ? "Dwell latched, recovery armed on close" : "Dwell did not latch",
  });

  return out;
}

function fmt(value: number | null): string {
  return value == null ? "—" : value.toFixed(1);
}
