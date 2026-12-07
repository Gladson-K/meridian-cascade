import { correctPressure, isQuarantined } from "./calibration.ts";
import { DT, LIMITS } from "./limits.ts";
import type {
  Alarm,
  Door,
  RecoveryEvent,
  Sample,
  SimState,
  Timers,
  Zone,
  ZoneId,
} from "./types.ts";

const ATM = 101_325;
const ZONE_ORDER: ZoneId[] = ["corridor", "gown", "airlock", "highcare"];

export const PLANT = {
  name: "Kaveri High-Care",
  line: "Line 2 · culture room",
  site: "Fieldline reference plant",
  profile: "Positive cascade",
  kit: "MCK-1",
  software: "Cascade Console v1",
} as const;

function zone(
  partial: Pick<Zone, "id" | "name" | "short" | "volumeM3" | "supplyM3h" | "extractM3h" | "leakOut" | "pressurePa" | "occupancy">,
): Zone {
  return {
    ...partial,
    rawReportedPa: partial.pressurePa,
    reportedPa: partial.pressurePa,
    tempC: 20,
    rh: 48,
    supplyScale: 1,
    extractScale: 1,
    biasPa: 0,
  };
}

function emptyTimers(): Timers {
  return {
    reversalS: 0,
    thinS: 0,
    dualS: 0,
    splitS: 0,
    silentS: 0,
    rhS: 0,
    dewS: 0,
    forceS: 0,
    gownRhS: 0,
    dwellS: { "c-g": 0, "g-a": 0, "a-h": 0 },
    recoveryS: { "c-g": 0, "g-a": 0, "a-h": 0 },
    recovering: { "c-g": false, "g-a": false, "a-h": false },
    baseline: { "c-g": 10, "g-a": 11, "a-h": 12 },
    recoveryOpenS: { "c-g": 0, "g-a": 0, "a-h": 0 },
  };
}

export function createInitialState(): SimState {
  const zones: Record<ZoneId, Zone> = {
    corridor: zone({
      id: "corridor",
      name: "Low-care corridor",
      short: "Corridor",
      volumeM3: 80,
      supplyM3h: 900,
      extractM3h: 798,
      leakOut: 0.012,
      pressurePa: 12,
      occupancy: 1,
    }),
    gown: zone({
      id: "gown",
      name: "Gowning",
      short: "Gown",
      volumeM3: 26,
      supplyM3h: 640,
      extractM3h: 557,
      leakOut: 0.0045,
      pressurePa: 22,
      occupancy: 1,
    }),
    airlock: zone({
      id: "airlock",
      name: "Personnel airlock",
      short: "Airlock",
      volumeM3: 12,
      supplyM3h: 380,
      extractM3h: 334,
      leakOut: 0.0022,
      pressurePa: 33,
      occupancy: 0,
    }),
    highcare: zone({
      id: "highcare",
      name: "High-care",
      short: "High-care",
      volumeM3: 64,
      supplyM3h: 1500,
      extractM3h: 1378,
      leakOut: 0.0034,
      pressurePa: 45,
      occupancy: 2,
    }),
  };
  const doors: Door[] = [
    { id: "c-g", a: "corridor", b: "gown", label: "Corridor / gown", airlock: false, open: false, wasOpen: false, cClosed: 0.0042, cOpen: 0.11 },
    { id: "g-a", a: "gown", b: "airlock", label: "Gown / airlock", airlock: true, open: false, wasOpen: false, cClosed: 0.0034, cOpen: 0.1 },
    { id: "a-h", a: "airlock", b: "highcare", label: "Airlock / high-care", airlock: true, open: false, wasOpen: false, cClosed: 0.0032, cOpen: 0.1 },
  ];
  const base: SimState = {
    t: 0,
    zones,
    doors,
    ahuOn: true,
    hepaDpPa: 142,
    hepaLoadPaPerMin: 0,
    weatherRh: 58,
    weatherC: 31,
    witnessBiasPa: 0.4,
    witnessReportedPa: 45.4,
    witnessRawPa: 45.4,
    witnessOnline: true,
    nodesOnline: true,
    stress: 4,
    timers: emptyTimers(),
    alarms: [],
    history: [],
    calibration: { primary: null, witness: null },
    mode: "production",
    recoveryEvents: [],
    recoveryPolicy: {
      productionS: LIMITS.recoveryLimitS,
      cleaningS: 300,
      source: "default",
      acceptedAtIso: null,
      acceptedBy: null,
    },
    interlock: "PERMIT",
    interlockState: {
      command: "PERMIT",
      feedback: "PERMIT",
      heartbeatAgeS: 0,
      gatewayOnline: true,
      stuckFeedback: null,
      bypass: null,
      wiringProved: false,
      wiringProvedAtIso: null,
      wiringProvedBy: null,
    },
    rng: 0x1a2b3c4d,
  };
  base.history = [sampleOf(base)];
  return base;
}

function mulberry(seed: number): { u: number; next: number } {
  let t = (seed + 0x6d2b79f5) >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const next = t >>> 0;
  return { u: (next >>> 0) / 4294967296, next };
}

function orifice(dp: number, c: number): number {
  if (c <= 0 || dp === 0) return 0;
  return Math.sign(dp) * c * Math.sqrt(Math.min(Math.abs(dp), 90));
}

/** Supply derate as the terminal HEPA loads. 1.0 clean, ~0.22 at 500 Pa. */
export function filterSupplyScale(hepaDpPa: number): number {
  if (hepaDpPa <= 160) return 1;
  if (hepaDpPa >= 520) return 0.22;
  return 1 - ((hepaDpPa - 160) / (520 - 160)) * 0.78;
}

export function dewPointC(tempC: number, rh: number): number {
  const clamped = Math.min(100, Math.max(1, rh));
  const a = 17.27;
  const b = 237.7;
  const gamma = Math.log(clamped / 100) + (a * tempC) / (b + tempC);
  return (b * gamma) / (a - gamma);
}

function integrate(state: SimState): SimState {
  const zones = structuredClone(state.zones) as SimState["zones"];
  const net: Record<ZoneId, number> = { corridor: 0, gown: 0, airlock: 0, highcare: 0 };
  const hepaScale = filterSupplyScale(state.hepaDpPa);

  for (const id of ZONE_ORDER) {
    const z = zones[id];
    const supply = state.ahuOn ? z.supplyM3h * z.supplyScale : 0;
    const extract = state.ahuOn ? z.extractM3h * z.extractScale : 0;
    const scale = id === "highcare" ? hepaScale : 1;
    net[id] += (supply * scale - extract) / 3600;
    net[id] -= orifice(z.pressurePa, z.leakOut);
  }

  for (const door of state.doors) {
    const c = door.open ? door.cOpen : door.cClosed;
    const q = orifice(zones[door.a].pressurePa - zones[door.b].pressurePa, c);
    net[door.a] -= q;
    net[door.b] += q;
  }

  let rng = state.rng;
  for (const id of ZONE_ORDER) {
    const z = zones[id];
    let dP = (net[id] / z.volumeM3) * ATM * DT;
    dP = Math.max(-8, Math.min(8, dP));
    z.pressurePa = Math.max(-12, Math.min(70, z.pressurePa + dP));
    const n1 = mulberry(rng);
    rng = n1.next;
    const noisy = z.pressurePa + z.biasPa + (n1.u - 0.5) * 0.28;
    z.rawReportedPa += (noisy - z.rawReportedPa) * 0.45;
    z.reportedPa =
      id === "highcare"
        ? correctPressure(z.rawReportedPa, state.calibration.primary)
        : z.rawReportedPa;

    const openToWetter = state.doors.some((d) => d.open && (d.a === id || d.b === id));
    const weatherPull = id === "corridor" ? 0.35 : openToWetter ? 0.22 : 0;
    const rhTarget = 48 * (1 - weatherPull) + state.weatherRh * weatherPull;
    const tempTarget = 20 * (1 - weatherPull) + state.weatherC * weatherPull;
    const tau = openToWetter ? 28 : 200;
    z.rh += ((rhTarget - z.rh) * DT) / tau;
    z.tempC += ((tempTarget - z.tempC) * DT) / tau;
    z.rh = Math.max(20, Math.min(98, z.rh));
  }

  // Mix across open doors so humidity actually crosses the airlock.
  for (const door of state.doors) {
    if (!door.open) continue;
    const A = zones[door.a];
    const B = zones[door.b];
    const mix = 0.18;
    const rhA = A.rh + (B.rh - A.rh) * mix;
    const rhB = B.rh + (A.rh - B.rh) * mix;
    A.rh = rhA;
    B.rh = rhB;
    const tA = A.tempC + (B.tempC - A.tempC) * mix * 0.6;
    const tB = B.tempC + (A.tempC - B.tempC) * mix * 0.6;
    A.tempC = tA;
    B.tempC = tB;
  }

  let witnessRawPa = state.witnessRawPa;
  if (state.witnessOnline) {
    const n2 = mulberry(rng);
    rng = n2.next;
    const noisy = zones.highcare.pressurePa + state.witnessBiasPa + (n2.u - 0.5) * 0.28;
    witnessRawPa += (noisy - witnessRawPa) * 0.45;
  }
  const witnessReportedPa = state.witnessOnline
    ? correctPressure(witnessRawPa, state.calibration.witness)
    : state.witnessReportedPa;

  const hepaDpPa = Math.max(
    40,
    state.hepaDpPa + (state.ahuOn ? (state.hepaLoadPaPerMin / 60) * DT : 0),
  );

  return { ...state, zones, witnessReportedPa, witnessRawPa, hepaDpPa, rng };
}

function hold(current: number, condition: boolean): number {
  return condition ? current + DT : 0;
}

function evaluate(state: SimState): SimState {
  const timers = structuredClone(state.timers) as Timers;
  let recoveryEvents = state.recoveryEvents;
  const doors = state.doors;
  const z = state.zones;
  const gA = doors.find((d) => d.id === "g-a")!;
  const aH = doors.find((d) => d.id === "a-h")!;

  for (const door of doors) {
    const dp = z[door.b].reportedPa - z[door.a].reportedPa;
    if (door.open) {
      timers.dwellS[door.id] = (timers.dwellS[door.id] ?? 0) + DT;
      timers.recovering[door.id] = false;
      timers.recoveryS[door.id] = 0;
    } else if (timers.recovering[door.id]) {
      timers.dwellS[door.id] = 0;
      timers.recoveryS[door.id] = (timers.recoveryS[door.id] ?? 0) + DT;
      const frozen = timers.baseline[door.id] ?? dp;
      if (dp >= frozen - LIMITS.recoveryBandPa && dp >= LIMITS.thinStepPa) {
        const durationS = timers.recoveryS[door.id] ?? 0;
        const openS = timers.recoveryOpenS[door.id] ?? 0;
        const clean =
          state.mode === "production" &&
          openS < LIMITS.dwellWatchS &&
          durationS < state.recoveryPolicy.productionS;
        const event: RecoveryEvent = {
          id: `${door.id}-${Math.round(state.t)}`,
          doorId: door.id,
          doorLabel: door.label,
          startedAtS: state.t - durationS,
          endedAtS: state.t,
          durationS,
          openS,
          mode: state.mode,
          clean,
        };
        recoveryEvents = [...recoveryEvents, event].slice(-200);
        timers.recovering[door.id] = false;
        timers.recoveryS[door.id] = 0;
        timers.baseline[door.id] = dp;
      }
    } else {
      timers.baseline[door.id] = dp;
      timers.dwellS[door.id] = 0;
      timers.recoveryS[door.id] = 0;
    }
  }

  const steps: { cleaner: ZoneId; dirtier: ZoneId; dp: number }[] = [
    { cleaner: "gown", dirtier: "corridor", dp: z.gown.reportedPa - z.corridor.reportedPa },
    { cleaner: "airlock", dirtier: "gown", dp: z.airlock.reportedPa - z.gown.reportedPa },
    { cleaner: "highcare", dirtier: "airlock", dp: z.highcare.reportedPa - z.airlock.reportedPa },
  ];
  const reversed = steps.some((s) => s.dp < LIMITS.reversalMarginPa);
  const thin = steps.some((s) => s.dp < LIMITS.thinStepPa);
  const outsideThin = z.corridor.reportedPa < LIMITS.thinStepPa;
  timers.reversalS = hold(timers.reversalS, reversed || z.highcare.reportedPa < LIMITS.highcareFloorPa);
  timers.thinS = hold(timers.thinS, thin || outsideThin);

  const dual = gA.open && aH.open;
  timers.dualS = hold(timers.dualS, dual);

  const primaryBlocked = isQuarantined(state.calibration.primary);
  const witnessBlocked = isQuarantined(state.calibration.witness);
  const split =
    state.witnessOnline &&
    state.nodesOnline &&
    !primaryBlocked &&
    !witnessBlocked &&
    Math.abs(z.highcare.reportedPa - state.witnessReportedPa) > LIMITS.sensorSplitPa;
  timers.splitS = hold(timers.splitS, split);
  timers.silentS = hold(timers.silentS, !state.witnessOnline || !state.nodesOnline);

  const hc = z.highcare;
  timers.rhS = hold(timers.rhS, hc.rh >= LIMITS.rhMajor);
  const dew = dewPointC(hc.tempC, hc.rh);
  timers.dewS = hold(timers.dewS, hc.tempC - dew < LIMITS.dewMarginC);
  timers.gownRhS = hold(timers.gownRhS, z.gown.rh >= LIMITS.gownRhMajor);

  const fatDoor = steps.some((s) => s.dp > LIMITS.doorForcePa);
  timers.forceS = hold(timers.forceS, fatDoor);

  const alarms: Alarm[] = [];
  const push = (active: boolean, alarm: Omit<Alarm, "active" | "heldS">, heldS: number) => {
    if (heldS > 0 || active) {
      alarms.push({ ...alarm, active, heldS });
    }
  };

  push(timers.reversalS >= LIMITS.reversalHoldS, {
    rule: "reversal",
    severity: "critical",
    title: "Cascade reversal",
    detail: "A cleaner room is no longer above its neighbour. Air can move the wrong way.",
  }, timers.reversalS);

  push(timers.thinS >= LIMITS.thinHoldS && timers.reversalS < LIMITS.reversalHoldS, {
    rule: "thin-margin",
    severity: "major",
    title: "Cascade margin thin",
    detail: `A step is under ${LIMITS.thinStepPa.toFixed(0)} Pa. The guidance band for unlike grades is about 10 Pa.`,
  }, timers.thinS);

  push(timers.dualS >= LIMITS.dualDoorHoldS, {
    rule: "dual-door",
    severity: "critical",
    title: "Both airlock doors open",
    detail: "The airlock is not a lock. Corridor air and high-care air share one volume.",
  }, timers.dualS);

  for (const door of doors) {
    const dwell = timers.dwellS[door.id] ?? 0;
    const major = dwell >= LIMITS.dwellMajorS;
    const watch = dwell >= LIMITS.dwellWatchS;
    if (watch) {
      alarms.push({
        rule: `dwell-${door.id}`,
        severity: major ? "major" : "watch",
        title: major ? `Door held · ${door.label}` : `Door dwell · ${door.label}`,
        detail: `${door.label} has been open for ${Math.round(dwell)} s.`,
        active: true,
        heldS: dwell,
      });
    }
    const rec = timers.recoveryS[door.id] ?? 0;
    const limitS =
      state.mode === "cleaning"
        ? state.recoveryPolicy.cleaningS
        : state.recoveryPolicy.productionS;
    if (timers.recovering[door.id] && rec >= limitS) {
      alarms.push({
        rule: `recovery-${door.id}`,
        severity: "major",
        title: `Recovery overdue · ${door.label}`,
        detail: `Differential has not returned within ${limitS} s of the door closing (${state.mode} limit).`,
        active: true,
        heldS: rec,
      });
    }
  }

  push(timers.splitS >= LIMITS.sensorSplitHoldS, {
    rule: "sensor-split",
    severity: "major",
    title: "High-care probes disagree",
    detail: `Primary and witness differ by more than ${LIMITS.sensorSplitPa} Pa. One of them is lying. Do not average them.`,
  }, timers.splitS);

  const quarantined = [
    primaryBlocked ? state.calibration.primary : null,
    witnessBlocked ? state.calibration.witness : null,
  ].filter((record): record is NonNullable<typeof record> => record != null);
  if (quarantined.length > 0) {
    const worst = quarantined.reduce((a, b) => (a.maxResidualPa >= b.maxResidualPa ? a : b));
    alarms.push({
      rule: "probe-quarantined",
      severity: "major",
      title: "Probe quarantined",
      detail: `${quarantined.length === 2 ? "Both high-care probes" : worst.probeId === "primary" ? "Primary probe" : "Witness probe"} failed the pump check (${worst.maxResidualPa.toFixed(1)} Pa residual). It is blocked, not averaged.`,
      active: true,
      heldS: worst.maxResidualPa,
    });
  }

  push(timers.silentS >= LIMITS.silentHoldS, {
    rule: "witness-silent",
    severity: "critical",
    title: "Contemporaneous record broken",
    detail: state.nodesOnline
      ? "Witness probe is silent. A single reading cannot support a release decision."
      : "Cascade nodes are silent. The console is no longer a contemporaneous record.",
  }, timers.silentS);

  const filterMajor = state.hepaDpPa >= LIMITS.filterMajorPa;
  const filterWatch = state.hepaDpPa >= LIMITS.filterWatchPa;
  if (filterWatch) {
    alarms.push({
      rule: "filter-load",
      severity: filterMajor ? "major" : "watch",
      title: filterMajor ? "HEPA loaded — change due" : "HEPA loading",
      detail: `Filter differential is ${state.hepaDpPa.toFixed(0)} Pa. Supply to high-care is derated.`,
      active: true,
      heldS: state.hepaDpPa,
    });
  }

  push(timers.rhS >= LIMITS.rhHoldS, {
    rule: "humidity",
    severity: "major",
    title: "High-care humidity hold lost",
    detail: `Relative humidity is ${hc.rh.toFixed(0)}%. Surface condensation and mould risk follow.`,
  }, timers.rhS);

  push(timers.dewS >= LIMITS.dewHoldS && timers.rhS < LIMITS.rhHoldS, {
    rule: "dew",
    severity: "watch",
    title: "Dew margin closing",
    detail: `Dew point is within ${LIMITS.dewMarginC}°C of room temperature.`,
  }, timers.dewS);

  push(timers.gownRhS >= LIMITS.gownRhHoldS, {
    rule: "wet-gown",
    severity: "major",
    title: "Gowning is wet",
    detail: "Moisture is parked in gowning. Do not carry it into high-care until the room dries.",
  }, timers.gownRhS);

  push(timers.forceS >= LIMITS.doorForceHoldS, {
    rule: "door-force",
    severity: "watch",
    title: "Door differential high",
    detail: `A step exceeds ${LIMITS.doorForcePa} Pa. Doors become hard to open and seals whistle.`,
  }, timers.forceS);

  let stress = state.stress;
  const anyDoor = doors.some((d) => d.open);
  stress += DT * ((dual ? 2.4 : 0) + (reversed ? 2.8 : 0) + (anyDoor ? 0.35 : 0) + (hc.rh > 60 ? 0.15 : 0));
  stress -= DT * (stress / 90);
  stress = Math.max(0, Math.min(100, stress));

  const commandBase: SimState["interlock"] =
    timers.dualS >= LIMITS.dualDoorHoldS || timers.reversalS >= LIMITS.reversalHoldS ? "INHIBIT" : "PERMIT";
  const heartbeatLost = state.interlockState.heartbeatAgeS > 5;
  const bypassActive =
    state.interlockState.bypass != null && state.interlockState.bypass.expiresAtS > state.t;
  const command: SimState["interlock"] =
    heartbeatLost ? "INHIBIT" : bypassActive ? "PERMIT" : commandBase;
  const feedback = state.interlockState.stuckFeedback ?? command;
  const disagree = feedback !== command;

  if (heartbeatLost) {
    alarms.push({
      rule: "heartbeat-lost",
      severity: "critical",
      title: "Gateway heartbeat lost",
      detail: `No heartbeat for ${Math.round(state.interlockState.heartbeatAgeS)} s. Coil forced INHIBIT.`,
      active: true,
      heldS: state.interlockState.heartbeatAgeS,
    });
  }
  if (disagree) {
    alarms.push({
      rule: "relay-disagree",
      severity: "critical",
      title: "Relay feedback disagrees",
      detail: `Command is ${command} but force-guided feedback reads ${feedback}. The coil did not do what it was told.`,
      active: true,
      heldS: Math.abs(state.interlockState.heartbeatAgeS),
    });
  }
  if (state.interlockState.bypass != null) {
    alarms.push({
      rule: "bypass-active",
      severity: bypassActive ? "major" : "watch",
      title: bypassActive ? "Interlock bypass active" : "Interlock bypass expired",
      detail: bypassActive
        ? `Bypass by ${state.interlockState.bypass.by}: ${state.interlockState.bypass.reason} (expires ${formatSim(state.interlockState.bypass.expiresAtS)}).`
        : `Bypass expired at ${formatSim(state.interlockState.bypass.expiresAtS)}. Remove the key.`,
      active: bypassActive,
      heldS: Math.max(0, state.t - state.interlockState.bypass.armedAtS),
    });
  }

  return {
    ...state,
    timers,
    alarms,
    stress,
    interlock: command,
    interlockState: { ...state.interlockState, command, feedback },
    recoveryEvents,
  };
}

function sampleOf(state: SimState): Sample {
  return {
    t: state.t,
    corridor: round1(state.zones.corridor.reportedPa),
    gown: round1(state.zones.gown.reportedPa),
    airlock: round1(state.zones.airlock.reportedPa),
    highcare: round1(state.zones.highcare.reportedPa),
    witness: round1(state.witnessReportedPa),
    hepa: Math.round(state.hepaDpPa),
  };
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function step(prev: SimState): SimState {
  const nextAge = prev.interlockState.gatewayOnline ? 0 : prev.interlockState.heartbeatAgeS + DT;
  const integrated = integrate({
    ...prev,
    interlockState: {
      ...prev.interlockState,
      heartbeatAgeS: nextAge,
    },
  });
  const timers = structuredClone(integrated.timers) as Timers;
  const doors = integrated.doors.map((door) => {
    const closing = door.wasOpen && !door.open;
    const opening = !door.wasOpen && door.open;
    if (closing) {
      timers.recoveryOpenS[door.id] = timers.dwellS[door.id] ?? 0;
      const frozen = timers.baseline[door.id] ?? 10;
      timers.baseline[door.id] = frozen > 1 ? frozen : 10;
      timers.recovering[door.id] = true;
      timers.recoveryS[door.id] = 0;
    }
    if (opening) {
      timers.recovering[door.id] = false;
      timers.recoveryS[door.id] = 0;
    }
    return { ...door, wasOpen: door.open };
  });
  const judged = evaluate({ ...integrated, doors, timers, t: prev.t + DT });
  let history = judged.history;
  if (Math.floor(judged.t / LIMITS.sampleEveryS) !== Math.floor(prev.t / LIMITS.sampleEveryS)) {
    history = [...history, sampleOf(judged)].slice(-LIMITS.historyKeep);
  }
  return { ...judged, history };
}

export function runSeconds(state: SimState, seconds: number): SimState {
  let s = state;
  for (let i = 0; i < seconds; i++) s = step(s);
  return s;
}

export function activeAlarms(state: SimState): Alarm[] {
  return state.alarms.filter((a) => a.active);
}

export function formatSim(t: number): string {
  const s = Math.max(0, Math.floor(t));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

export function cascadeHeld(state: SimState): boolean {
  return !activeAlarms(state).some((a) => a.severity === "critical" || a.rule === "thin-margin");
}
