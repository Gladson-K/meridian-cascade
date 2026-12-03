/** Alarm philosophy for Cascade Console v1. Delays are explicit so a door
 * transient is not treated as a cascade failure — the same justification Annex 1
 * asks a site to document inside its contamination control strategy. */
export const LIMITS = {
  reversalHoldS: 8,
  /** Cleaner room must stay this many Pa above the dirtier neighbour. */
  reversalMarginPa: 0.8,
  thinHoldS: 12,
  thinStepPa: 6,
  dualDoorHoldS: 3,
  dwellWatchS: 40,
  dwellMajorS: 90,
  recoveryLimitS: 75,
  recoveryBandPa: 3,
  sensorSplitPa: 8,
  sensorSplitHoldS: 12,
  /** V2: residual above this on any pump point quarantines the probe. */
  calibrationResidualPa: 2,
  calibrationPointsPa: [0, 15, 30, 45],
  silentHoldS: 10,
  filterWatchPa: 280,
  filterMajorPa: 380,
  rhMajor: 65,
  rhHoldS: 20,
  gownRhMajor: 60,
  gownRhHoldS: 12,
  highcareFloorPa: 8,
  dewMarginC: 3.5,
  dewHoldS: 15,
  doorForcePa: 37,
  doorForceHoldS: 10,
  sampleEveryS: 2,
  historyKeep: 90,
} as const;

export const DT = 1;
