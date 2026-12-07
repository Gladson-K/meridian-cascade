export type ZoneId = "corridor" | "gown" | "airlock" | "highcare";

export type Severity = "watch" | "major" | "critical";

export interface Zone {
  id: ZoneId;
  name: string;
  short: string;
  volumeM3: number;
  supplyM3h: number;
  extractM3h: number;
  /** Orifice coefficient to outside, m³/s per √Pa. */
  leakOut: number;
  pressurePa: number;
  /** Uncorrected smoothed reading; calibration is applied to build `reportedPa`. */
  rawReportedPa: number;
  reportedPa: number;
  tempC: number;
  rh: number;
  occupancy: number;
  supplyScale: number;
  extractScale: number;
  biasPa: number;
}

export interface Door {
  id: string;
  a: ZoneId;
  b: ZoneId;
  label: string;
  airlock: boolean;
  open: boolean;
  /** Latched so a close is visible on the next tick, not only inside one step. */
  wasOpen: boolean;
  /** Closed-door orifice coefficient. */
  cClosed: number;
  cOpen: number;
}

export interface Alarm {
  rule: string;
  severity: Severity;
  title: string;
  detail: string;
  active: boolean;
  heldS: number;
}

export type ProbeId = "primary" | "witness";

export type CalibrationStatus = "valid" | "quarantined";

export interface CalibrationPoint {
  /** Pressure applied by the hand pump, Pa. */
  setPa: number;
  /** What the probe reported at that pressure, Pa. */
  measuredPa: number;
}

export interface CalibrationFit {
  biasPa: number;
  span: number;
  /** |measured − (bias + span·set)| for each point. */
  residualsPa: number[];
  maxResidualPa: number;
  status: CalibrationStatus;
}

export interface CalibrationRecord extends CalibrationFit {
  probeId: ProbeId;
  points: CalibrationPoint[];
  certificateId: string;
  calibratedAtIso: string;
  by: string;
}

export interface CalibrationState {
  primary: CalibrationRecord | null;
  witness: CalibrationRecord | null;
}

export interface Sample {
  t: number;
  corridor: number;
  gown: number;
  airlock: number;
  highcare: number;
  witness: number;
  hepa: number;
}

export interface Timers {
  reversalS: number;
  thinS: number;
  dualS: number;
  splitS: number;
  silentS: number;
  rhS: number;
  dewS: number;
  forceS: number;
  gownRhS: number;
  dwellS: Record<string, number>;
  recoveryS: Record<string, number>;
  recovering: Record<string, boolean>;
  baseline: Record<string, number>;
  /** How long the door was open when the close armed recovery. */
  recoveryOpenS: Record<string, number>;
}

export type OpsMode = "production" | "cleaning";

export interface RecoveryEvent {
  id: string;
  doorId: string;
  doorLabel: string;
  startedAtS: number;
  endedAtS: number;
  durationS: number;
  openS: number;
  mode: OpsMode;
  /** Production close, opened briefly, and returned without an overdue alarm. */
  clean: boolean;
}

export interface RecoveryPolicy {
  productionS: number;
  cleaningS: number;
  source: "default" | "accepted";
  acceptedAtIso: string | null;
  acceptedBy: string | null;
}

export interface SimState {
  t: number;
  zones: Record<ZoneId, Zone>;
  doors: Door[];
  ahuOn: boolean;
  hepaDpPa: number;
  hepaLoadPaPerMin: number;
  weatherRh: number;
  weatherC: number;
  witnessBiasPa: number;
  witnessReportedPa: number;
  /** Uncorrected smoothed witness reading; calibration builds `witnessReportedPa`. */
  witnessRawPa: number;
  witnessOnline: boolean;
  nodesOnline: boolean;
  stress: number;
  timers: Timers;
  alarms: Alarm[];
  history: Sample[];
  calibration: CalibrationState;
  mode: OpsMode;
  recoveryEvents: RecoveryEvent[];
  recoveryPolicy: RecoveryPolicy;
  /** Interlock coil command the kit relay R1 would carry. */
  interlock: "PERMIT" | "INHIBIT";
  interlockState: InterlockState;
  rng: number;
}

export type RelayBit = "PERMIT" | "INHIBIT";

export interface BypassRecord {
  reason: string;
  by: string;
  armedAtS: number;
  expiresAtS: number;
}

export interface InterlockState {
  command: RelayBit;
  /** Force-guided feedback contact. May disagree when the relay is stuck. */
  feedback: RelayBit;
  /** Seconds since the last gateway heartbeat. >5 s fails safe. */
  heartbeatAgeS: number;
  /** False when the gateway lead is pulled; used by the demonstration. */
  gatewayOnline: boolean;
  /** Demonstration fault: coil mechanically stuck in this state. */
  stuckFeedback: RelayBit | null;
  bypass: BypassRecord | null;
  wiringProved: boolean;
  wiringProvedAtIso: string | null;
  wiringProvedBy: string | null;
}

export interface LedgerEntry {
  id: string;
  rule: string;
  severity: Severity;
  title: string;
  detail: string;
  openedAtS: number;
  closedAtS: number | null;
  acked: boolean;
}

export interface CheckItem {
  id: string;
  title: string;
  detail: string;
  done: boolean;
}
