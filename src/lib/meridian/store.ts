import { create } from "zustand";
import { defaultChecks } from "./kit.ts";
import { activeAlarms, step } from "./physics.ts";
import { armScenario, toggleDoor } from "./scenarios.ts";
import type {
  CalibrationRecord,
  CalibrationState,
  CheckItem,
  LedgerEntry,
  ProbeId,
  SimState,
} from "./types.ts";

const LEDGER_KEY = "mck1-ledger";
const CHECK_KEY = "mck1-checks";
const CALIBRATION_KEY = "mck1-calibration";

interface MeridianStore {
  sim: SimState;
  running: boolean;
  speed: number;
  ledger: LedgerEntry[];
  checks: CheckItem[];
  calibration: CalibrationState;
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
    const calibration = get().calibration;
    set({
      sim: { ...armScenario(id), calibration },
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
  hydrate: () => {
    if (typeof localStorage === "undefined") return;
    try {
      const ledgerRaw = localStorage.getItem(LEDGER_KEY);
      const checkRaw = localStorage.getItem(CHECK_KEY);
      const calibrationRaw = localStorage.getItem(CALIBRATION_KEY);
      const ledger = ledgerRaw ? (JSON.parse(ledgerRaw) as LedgerEntry[]) : null;
      const saved = checkRaw ? (JSON.parse(checkRaw) as { id: string; done: boolean }[]) : null;
      const checks = defaultChecks().map((item) => ({
        ...item,
        done: saved?.find((row) => row.id === item.id)?.done ?? false,
      }));
      const calibration = parseCalibration(calibrationRaw);
      set({
        ledger: Array.isArray(ledger) ? ledger.slice(0, 200) : [],
        checks,
        calibration,
        sim: { ...get().sim, calibration },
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
) {
  try {
    localStorage.setItem(LEDGER_KEY, JSON.stringify(ledger));
    localStorage.setItem(
      CHECK_KEY,
      JSON.stringify(checks.map((item) => ({ id: item.id, done: item.done }))),
    );
    localStorage.setItem(CALIBRATION_KEY, JSON.stringify(calibration));
  } catch {
    /* private mode */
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
