import { activeAlarms, dewPointC, formatSim, PLANT } from "./physics.ts";
import { recoveryStats } from "./recovery.ts";
import type { LedgerEntry, SimState } from "./types.ts";

export function buildDossier(state: SimState, ledger: LedgerEntry[], checksDone: number, checksTotal: number): string {
  const z = state.zones;
  const alarms = activeAlarms(state);
  const dew = dewPointC(z.highcare.tempC, z.highcare.rh);
  const lines: string[] = [];
  lines.push(`# Integrity dossier — ${PLANT.name}`);
  lines.push("");
  lines.push(`- Kit: ${PLANT.kit}`);
  lines.push(`- Software: ${PLANT.software}`);
  lines.push(`- Profile: ${PLANT.profile}`);
  lines.push(`- Line: ${PLANT.line}`);
  lines.push(`- Simulated time: ${formatSim(state.t)} (model seconds, not a wall clock)`);
  lines.push(`- Interlock command bit R1: **${state.interlock}**`);
  lines.push(`- Envelope stress index: ${state.stress.toFixed(0)} / 100`);
  lines.push(`- Commissioning checks ticked: ${checksDone} / ${checksTotal}`);
  lines.push("");
  lines.push("This dossier is a contemporaneous extract of the demonstration model.");
  lines.push("It is not a batch-release record and not a substitute for qualification.");
  lines.push("");
  lines.push("## Zone readings (reported)");
  lines.push("");
  lines.push("| Zone | Pa | °C | %RH | People |");
  lines.push("|---|---:|---:|---:|---:|");
  for (const id of ["corridor", "gown", "airlock", "highcare"] as const) {
    const room = z[id];
    lines.push(
      `| ${room.name} | ${room.reportedPa.toFixed(1)} | ${room.tempC.toFixed(1)} | ${room.rh.toFixed(0)} | ${room.occupancy} |`,
    );
  }
  lines.push("");
  lines.push(`- High-care witness: ${state.witnessOnline ? `${state.witnessReportedPa.toFixed(1)} Pa` : "SILENT"}`);
  lines.push(`- HEPA differential F1: ${state.hepaDpPa.toFixed(0)} Pa`);
  lines.push(`- High-care dew point: ${dew.toFixed(1)} °C (margin ${(z.highcare.tempC - dew).toFixed(1)} °C)`);
  lines.push("");
  lines.push("## Probe calibration certificates");
  lines.push("");
  for (const probe of ["primary", "witness"] as const) {
    const record = state.calibration[probe];
    const label = probe === "primary" ? "Primary high-care" : "Witness";
    if (!record) {
      lines.push(`- ${label}: not calibrated this session`);
      continue;
    }
    const verdict = record.status === "quarantined" ? "QUARANTINED — blocked, not averaged" : "VALID";
    lines.push(
      `- ${label}: **${verdict}** · ${record.certificateId} · ${record.calibratedAtIso} · by ${record.by} · bias ${record.biasPa.toFixed(2)} Pa · span ${record.span.toFixed(3)} · max residual ${record.maxResidualPa.toFixed(2)} Pa`,
    );
  }
  lines.push("");
  lines.push("## Recovery SOP");
  lines.push("");
  const recovery = recoveryStats(state.recoveryEvents);
  lines.push(
    `- Production limit: ${state.recoveryPolicy.productionS} s (${state.recoveryPolicy.source}${state.recoveryPolicy.acceptedBy ? `, ${state.recoveryPolicy.acceptedBy}` : ""}${state.recoveryPolicy.acceptedAtIso ? `, ${state.recoveryPolicy.acceptedAtIso}` : ""})`,
  );
  lines.push(`- Cleaning limit: ${state.recoveryPolicy.cleaningS} s`);
  lines.push(
    `- Clean production closes: ${recovery.overall.n} · p50 ${recovery.overall.p50 == null ? "—" : `${recovery.overall.p50.toFixed(1)} s`} · p90 ${recovery.overall.p90 == null ? "—" : `${recovery.overall.p90.toFixed(1)} s`}`,
  );
  lines.push(`- Active mode: ${state.mode}`);
  lines.push("");
  lines.push("## Interlock");
  lines.push("");
  lines.push(`- Command: ${state.interlockState.command} · feedback: ${state.interlockState.feedback}`);
  lines.push(`- Heartbeat age: ${Math.round(state.interlockState.heartbeatAgeS)} s`);
  lines.push(`- Wiring prove-out: ${state.interlockState.wiringProved ? `proved ${state.interlockState.wiringProvedAtIso ?? ""} ${state.interlockState.wiringProvedBy ?? ""}`.trim() : "NOT PROVED"}`);
  if (state.interlockState.bypass) {
    const b = state.interlockState.bypass;
    lines.push(`- Bypass: ${b.by} · ${b.reason} · expires ${formatSim(b.expiresAtS)}`);
  } else {
    lines.push("- Bypass: none");
  }
  lines.push("");
  lines.push("## Doors");
  lines.push("");
  for (const door of state.doors) {
    lines.push(`- ${door.label}: ${door.open ? "OPEN" : "closed"}`);
  }
  lines.push("");
  lines.push("## Active alarms");
  lines.push("");
  if (alarms.length === 0) lines.push("None.");
  for (const alarm of alarms) {
    lines.push(`- **${alarm.severity.toUpperCase()}** ${alarm.title} — ${alarm.detail}`);
  }
  lines.push("");
  lines.push("## Ledger");
  lines.push("");
  if (ledger.length === 0) lines.push("No latched events in this session.");
  for (const entry of ledger) {
    const span =
      entry.closedAtS == null
        ? `open since ${formatSim(entry.openedAtS)}`
        : `${formatSim(entry.openedAtS)} → ${formatSim(entry.closedAtS)}`;
    lines.push(
      `- [${entry.acked ? "acked" : "unacked"}] ${entry.severity} · ${entry.title} · ${span}`,
    );
  }
  lines.push("");
  lines.push("## What this file is allowed to support");
  lines.push("");
  lines.push("- A shift conversation about whether the cascade held.");
  lines.push("- A challenge record from the scenario lab (both doors, starve, drift, silence, humidity).");
  lines.push("- Evidence that alarm delays exist and are finite, so they can be justified.");
  lines.push("");
  lines.push("## What it is not allowed to support");
  lines.push("");
  lines.push("- Release of product.");
  lines.push("- ISO 14644 classification or requalification.");
  lines.push("- A claim that particle counts, viable counts, or airflow velocity were measured.");
  lines.push("");
  return lines.join("\n");
}
