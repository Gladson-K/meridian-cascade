import { create } from "zustand";
import { defaultChecks } from "./kit.ts";
import { activeAlarms, step } from "./physics.ts";
import { armScenario, toggleDoor } from "./scenarios.ts";
import { proposeRecoveryLimit, scriptRecoveryCloses } from "./recovery.ts";
import type {
  CalibrationRecord,
  CalibrationState,
  CheckItem,
  LedgerEntry,
  OpsMode,
  ProbeId,
  RecoveryPolicy,
  SimState,
} from "./types.ts";

const LEDGER_KEY = "mck1-ledger";
const CHECK_KEY = "mck1-checks";
const CALIBRATION_KEY = "mck1-calibration";
const RECOVERY_KEY = "mck1-recovery-policy";
const MODE_KEY = "mck1-mode";

interface MeridianStore {
  sim: SimState;
  running: boolean;
  speed: number;
  ledger: LedgerEntry[];
  checks: CheckItem[];
  calibration: CalibrationState;
  recoveryPolicy: RecoveryPolicy;
  mode: OpsMode;
  scenarioId: string;
  setRunning: (running: boolean) => void;
  setSpeed: (speed: number) => void;
  tick: (steps: number) => void;
  arm: (id: string) => void;
  toggle: (doorId: string) => void;
  ack: (id: string) => void;
  toggleCheck: (id: string) => void;
  saveCalibration: (probeId: ProbeId, record: CalibrationRecord) => void;
  clearCalibration: (probeId: ProbeId) => void;
  setMode: (mode: OpsMode) => void;
  acceptRecoveryLimit: (by: string) => void;
  setRecoveryPolicy: (patch: { productionS?: number; cleaningS?: number; by?: string }) => void;
  seedRecoveryHistory: () => void;
  proveWiring: (by: string) => void;
  armBypass: (reason: string, by: string, seconds: number) => void;
  clearBypass: () => void;
  heartbeat: () => void;
  pullGateway: () => void;
  stickRelay: (bit: "PERMIT" | "INHIBIT" | null) => void;
  hydrate: () => void;
}

function latch(sim: SimState, ledger: LedgerEntry[], prevRules: Set<string>): LedgerEntry[] {
  const active = activeAlarms(sim);
  const activeRules = new Set(active.map((alarm) => alarm.rule));
  let next = ledger;
  let changed = false;
  for (const alarm of active) {
    if (!prevRules.has(alarm.rule)) {
      changed = true;
      next = [
        {
          id: `${alarm.rule}-${sim.t}`,
          rule: alarm.rule,
          severity: alarm.severity,
          title: alarm.title,
          detail: alarm.detail,
          openedAtS: sim.t,
          closedAtS: null,
          acked: false,
        },
        ...next,
      ].slice(0, 200);
    }
  }
  const closed = next.map((entry) => {
    if (entry.closedAtS == null && !activeRules.has(entry.rule)) {
      changed = true;
      return { ...entry, closedAtS: sim.t };
    }
    return entry;
  });
  return changed ? closed : ledger;
}

export const useMeridian = create<MeridianStore>((set, get) => ({
  sim: armScenario("nominal"),
  running: true,
  speed: 1,
  ledger: [],
  checks: defaultChecks(),
  calibration: { primary: null, witness: null },
  recoveryPolicy: {
    productionS: 75,
    cleaningS: 300,
    source: "default",
    acceptedAtIso: null,
    acceptedBy: null,
  },
  mode: "production",
  scenarioId: "nominal",
  setRunning: (running) => set({ running }),
  setSpeed: (speed) => set({ speed }),
  tick: (steps) => {
    let sim = get().sim;
    let ledger = get().ledger;
    const count = Math.max(1, Math.min(20, steps));
    for (let i = 0; i < count; i++) {
      const prev = new Set(activeAlarms(sim).map((alarm) => alarm.rule));
      sim = step(sim);
      ledger = latch(sim, ledger, prev);
    }
    set({ sim, ledger });
  },
  arm: (id) => {
    const { calibration, recoveryPolicy, mode } = get();
    set({
      sim: { ...armScenario(id), calibration, recoveryPolicy, mode },
      scenarioId: id,
      running: true,
    });
  },
  toggle: (doorId) => set({ sim: toggleDoor(get().sim, doorId) }),
  ack: (id) =>
    set({
      ledger: get().ledger.map((entry) => (entry.id === id ? { ...entry, acked: true } : entry)),
    }),
  toggleCheck: (id) =>
    set({
      checks: get().checks.map((item) => (item.id === id ? { ...item, done: !item.done } : item)),
    }),
  saveCalibration: (probeId, record) => {
    const calibration = { ...get().calibration, [probeId]: record };
    set({ calibration, sim: { ...get().sim, calibration } });
  },
  clearCalibration: (probeId) => {
    const calibration = { ...get().calibration, [probeId]: null };
    set({ calibration, sim: { ...get().sim, calibration } });
  },
  proveWiring: (by) => {
    const interlockState = {
      ...get().sim.interlockState,
      wiringProved: true,
      wiringProvedAtIso: new Date().toISOString(),
      wiringProvedBy: by.trim() || "unattributed",
    };
    set({ sim: { ...get().sim, interlockState } });
  },
  armBypass: (reason, by, seconds) => {
    const reasonText = reason.trim();
    const byText = by.trim();
    if (!reasonText || !byText) return;
    const t = get().sim.t;
    const duration = Math.max(5, Math.min(3600, Math.round(seconds)));
    const interlockState = {
      ...get().sim.interlockState,
      bypass: { reason: reasonText, by: byText, armedAtS: t, expiresAtS: t + duration },
    };
    set({ sim: { ...get().sim, interlockState } });
  },
  clearBypass: () => {
    set({ sim: { ...get().sim, interlockState: { ...get().sim.interlockState, bypass: null } } });
  },
  heartbeat: () => {
    set({ sim: { ...get().sim, interlockState: { ...get().sim.interlockState, heartbeatAgeS: 0, gatewayOnline: true } } });
  },
  pullGateway: () => {
    set({ sim: { ...get().sim, interlockState: { ...get().sim.interlockState, heartbeatAgeS: 99, gatewayOnline: false } } });
  },
  stickRelay: (bit) => {
    set({
      sim: {
        ...get().sim,
        interlockState: { ...get().sim.interlockState, stuckFeedback: bit },
      },
    });
  },
  setMode: (mode) => set({ mode, sim: { ...get().sim, mode } }),
  acceptRecoveryLimit: (by) => {
    const proposal = proposeRecoveryLimit(get().sim.recoveryEvents);
    if (!proposal) return;
    const policy: RecoveryPolicy = {
      ...get().recoveryPolicy,
      productionS: proposal.suggestedS,
      cleaningS: Math.max(get().recoveryPolicy.cleaningS, proposal.suggestedS * 4),
      source: "accepted",
      acceptedAtIso: new Date().toISOString(),
      acceptedBy: by.trim() || "unattributed",
    };
    set({ recoveryPolicy: policy, sim: { ...get().sim, recoveryPolicy: policy } });
  },
  seedRecoveryHistory: () => {
    set({ sim: scriptRecoveryCloses(get().sim, "a-h", 10) });
  },
  setRecoveryPolicy: ({ productionS, cleaningS, by }) => {
    const previous = get().recoveryPolicy;
    const policy: RecoveryPolicy = {
      ...previous,
      productionS: clampLimit(productionS ?? previous.productionS),
      cleaningS: clampLimit(cleaningS ?? previous.cleaningS),
      source: "accepted",
      acceptedAtIso: new Date().toISOString(),
      acceptedBy: by?.trim() || previous.acceptedBy || "unattributed",
    };
    set({ recoveryPolicy: policy, sim: { ...get().sim, recoveryPolicy: policy } });
  },
  hydrate: () => {
    if (typeof localStorage === "undefined") return;
    try {
      const ledgerRaw = localStorage.getItem(LEDGER_KEY);
      const checkRaw = localStorage.getItem(CHECK_KEY);
      const calibrationRaw = localStorage.getItem(CALIBRATION_KEY);
      const policyRaw = localStorage.getItem(RECOVERY_KEY);
      const modeRaw = localStorage.getItem(MODE_KEY);
      const ledger = ledgerRaw ? (JSON.parse(ledgerRaw) as LedgerEntry[]) : null;
      const saved = checkRaw ? (JSON.parse(checkRaw) as { id: string; done: boolean }[]) : null;
      const checks = defaultChecks().map((item) => ({
        ...item,
        done: saved?.find((row) => row.id === item.id)?.done ?? false,
      }));
      const calibration = parseCalibration(calibrationRaw);
      const recoveryPolicy = parsePolicy(policyRaw);
      const mode = modeRaw === "cleaning" ? "cleaning" : "production";
      set({
        ledger: Array.isArray(ledger) ? ledger.slice(0, 200) : [],
        checks,
        calibration,
        recoveryPolicy,
        mode,
        sim: { ...get().sim, calibration, recoveryPolicy, mode },
      });
    } catch {
      set({ checks: defaultChecks() });
    }
  },
}));

export function persistMeridian(
  ledger: LedgerEntry[],
  checks: CheckItem[],
  calibration: CalibrationState,
  recoveryPolicy: RecoveryPolicy,
  mode: OpsMode,
) {
  try {
    localStorage.setItem(LEDGER_KEY, JSON.stringify(ledger));
    localStorage.setItem(
      CHECK_KEY,
      JSON.stringify(checks.map((item) => ({ id: item.id, done: item.done }))),
    );
    localStorage.setItem(CALIBRATION_KEY, JSON.stringify(calibration));
    localStorage.setItem(RECOVERY_KEY, JSON.stringify(recoveryPolicy));
    localStorage.setItem(MODE_KEY, mode);
  } catch {
    /* private mode */
  }
}

function clampLimit(value: number): number {
  if (!Number.isFinite(value)) return 75;
  return Math.max(5, Math.min(3600, Math.round(value)));
}

function parsePolicy(raw: string | null): RecoveryPolicy {
  const fallback: RecoveryPolicy = {
    productionS: 75,
    cleaningS: 300,
    source: "default",
    acceptedAtIso: null,
    acceptedBy: null,
  };
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw) as Partial<RecoveryPolicy>;
    return {
      productionS: clampLimit(Number(parsed.productionS ?? fallback.productionS)),
      cleaningS: clampLimit(Number(parsed.cleaningS ?? fallback.cleaningS)),
      source: parsed.source === "accepted" ? "accepted" : "default",
      acceptedAtIso: parsed.acceptedAtIso ?? null,
      acceptedBy: parsed.acceptedBy ?? null,
    };
  } catch {
    return fallback;
  }
}

function parseCalibration(raw: string | null): CalibrationState {
  const empty: CalibrationState = { primary: null, witness: null };
  if (!raw) return empty;
  try {
    const parsed = JSON.parse(raw) as Partial<CalibrationState>;
    return {
      primary: parsed.primary ?? null,
      witness: parsed.witness ?? null,
    };
  } catch {
    return empty;
  }
}
