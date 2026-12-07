import { runSeconds, step } from "./physics.ts";
import { setDoor } from "./scenarios.ts";
import type { OpsMode, RecoveryEvent, SimState } from "./types.ts";

export interface DoorRecoveryStats {
  doorId: string;
  doorLabel: string;
  n: number;
  p50: number | null;
  p90: number | null;
  lastS: number | null;
}

export interface RecoveryStats {
  overall: Omit<DoorRecoveryStats, "doorId" | "doorLabel"> & { n: number };
  byDoor: DoorRecoveryStats[];
}

export interface RecoveryProposal {
  suggestedS: number;
  p90: number;
  p50: number;
  sampleN: number;
  floorS: number;
}

export const MIN_CLEAN_SAMPLES = 8;
export const MIN_PROPOSED_LIMIT_S = 15;
export const DEFAULT_CLEANING_LIMIT_S = 300;

/** Linear-interpolated percentile (type 7), the same convention as a spreadsheet. */
export function percentile(values: number[], p: number): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const rank = ((sorted.length - 1) * Math.max(0, Math.min(100, p))) / 100;
  const lower = Math.floor(rank);
  const upper = Math.ceil(rank);
  if (lower === upper) return sorted[lower];
  const weight = rank - lower;
  return sorted[lower] * (1 - weight) + sorted[upper] * weight;
}

export function cleanProductionEvents(events: RecoveryEvent[]): RecoveryEvent[] {
  return events.filter((event) => event.mode === "production" && event.clean);
}

export function recoveryStats(events: RecoveryEvent[]): RecoveryStats {
  const clean = cleanProductionEvents(events);
  const durations = clean.map((event) => event.durationS);
  const byDoorMap = new Map<string, { label: string; values: number[]; last: number | null }>();
  for (const event of clean) {
    const row = byDoorMap.get(event.doorId) ?? { label: event.doorLabel, values: [], last: null };
    row.values.push(event.durationS);
    row.last = event.durationS;
    byDoorMap.set(event.doorId, row);
  }
  return {
    overall: {
      n: clean.length,
      p50: percentile(durations, 50),
      p90: percentile(durations, 90),
      lastS: clean.length > 0 ? clean[clean.length - 1].durationS : null,
    },
    byDoor: [...byDoorMap.entries()].map(([doorId, row]) => ({
      doorId,
      doorLabel: row.label,
      n: row.values.length,
      p50: percentile(row.values, 50),
      p90: percentile(row.values, 90),
      lastS: row.last,
    })),
  };
}

export function proposeRecoveryLimit(
  events: RecoveryEvent[],
  minSamples = MIN_CLEAN_SAMPLES,
): RecoveryProposal | null {
  const clean = cleanProductionEvents(events);
  const durations = clean.map((event) => event.durationS);
  const p90 = percentile(durations, 90);
  const p50 = percentile(durations, 50);
  if (p90 == null || p50 == null || clean.length < minSamples) return null;
  return {
    suggestedS: Math.max(MIN_PROPOSED_LIMIT_S, Math.ceil(p90)),
    p90,
    p50,
    sampleN: clean.length,
    floorS: MIN_PROPOSED_LIMIT_S,
  };
}

export function isOverdue(durationS: number, mode: OpsMode, policy: { productionS: number; cleaningS: number }): boolean {
  return durationS >= (mode === "cleaning" ? policy.cleaningS : policy.productionS);
}

/** Demonstration helper: open and close one leaf repeatedly to build a sample. */
export function scriptRecoveryCloses(state: SimState, doorId: string, cycles: number): SimState {
  let s = state;
  for (let i = 0; i < cycles; i++) {
    s = step(setDoor(s, doorId, true));
    s = runSeconds(s, 6);
    s = step(setDoor(s, doorId, false));
    s = runSeconds(s, 150);
  }
  return s;
}
