import { createInitialState } from "./physics.ts";
import type { SimState, ZoneId } from "./types.ts";

export interface Scenario {
  id: string;
  title: string;
  summary: string;
  expect: string;
}

export const SCENARIOS: Scenario[] = [
  {
    id: "nominal",
    title: "Doors closed, AHU steady",
    summary: "Design cascade. Use this as the zero before a challenge.",
    expect: "No critical alarm. Steps stay above 6 Pa.",
  },
  {
    id: "dual-door",
    title: "Shift-change bypass",
    summary: "Both airlock leaves open, the way a trolley actually moves.",
    expect: "Critical dual-door within a few seconds. Relay bit goes INHIBIT.",
  },
  {
    id: "supply-starve",
    title: "High-care supply starves",
    summary: "Terminal supply falls to about 8%. Extract keeps pulling.",
    expect: "Cascade reversal. High-care drops through the airlock.",
  },
  {
    id: "filter-load",
    title: "HEPA at end of life",
    summary: "Filter differential starts at 410 Pa and keeps climbing.",
    expect: "Filter alarm, then supply derate and a thinning cascade.",
  },
  {
    id: "probe-drift",
    title: "Witness probe drifted",
    summary: "Witness reads 14 Pa high. Primary is still honest.",
    expect: "Probes-disagree alarm. Do not average them.",
  },
  {
    id: "witness-dark",
    title: "Witness goes silent",
    summary: "The second high-care probe stops reporting.",
    expect: "Record-broken alarm. Release on one probe is refused.",
  },
  {
    id: "monsoon",
    title: "Monsoon door propped",
    summary: "Corridor weather is wet. The outer door stays open.",
    expect: "Gowning gets wet. High-care stays dry while the cascade still blows outward.",
  },
  {
    id: "door-ajar",
    title: "High-care door ajar",
    summary: "Airlock-to-high-care leaf left open past the dwell limit.",
    expect: "Dwell watch, then major. Recovery clock arms on close.",
  },
  {
    id: "relay-stuck",
    title: "Relay stuck permitted",
    summary: "Coil command goes INHIBIT but the force-guided contact stays made.",
    expect: "Command/feedback disagree alarm. A prove-out catches it before a bypass.",
  },
  {
    id: "gateway-pulled",
    title: "Gateway lead pulled",
    summary: "The gateway heartbeat stops reaching the console.",
    expect: "After 5 s the console forces INHIBIT without a command from the room.",
  },
  {
    id: "bypass",
    title: "Bypass key on",
    summary: "A spring-return bypass key is turned with a reason and an expiry.",
    expect: "Bypass is recorded. When it expires the coil returns to command.",
  },
];

export function armScenario(id: string): SimState {
  const state = createInitialState();
  switch (id) {
    case "nominal":
      return state;
    case "dual-door":
      return setDoor(setDoor(state, "g-a", true), "a-h", true);
    case "supply-starve":
      return scaleZone(state, "highcare", { supplyScale: 0.08 });
    case "filter-load":
      return { ...state, hepaDpPa: 410, hepaLoadPaPerMin: 8 };
    case "probe-drift":
      return {
        ...state,
        witnessBiasPa: 14,
        witnessReportedPa: state.zones.highcare.pressurePa + 14,
        witnessRawPa: state.zones.highcare.pressurePa + 14,
      };
    case "witness-dark":
      return { ...state, witnessOnline: false };
    case "monsoon":
      return setDoor(
        {
          ...state,
          weatherRh: 90,
          weatherC: 33,
          zones: {
            ...state.zones,
            corridor: { ...state.zones.corridor, rh: 78, tempC: 28 },
          },
        },
        "c-g",
        true,
      );
    case "door-ajar":
      return setDoor(state, "a-h", true);
    case "relay-stuck":
      return {
        ...setDoor(setDoor(state, "g-a", true), "a-h", true),
        interlockState: { ...state.interlockState, stuckFeedback: "PERMIT" },
      };
    case "gateway-pulled":
      return {
        ...state,
        interlockState: { ...state.interlockState, heartbeatAgeS: 99, gatewayOnline: false },
      };
    case "bypass":
      return {
        ...state,
        interlockState: {
          ...state.interlockState,
          bypass: {
            reason: "Commissioning walk",
            by: "commissioning engineer",
            armedAtS: state.t,
            expiresAtS: state.t + 120,
          },
        },
      };
    default:
      return state;
  }
}

export function setDoor(state: SimState, id: string, open: boolean): SimState {
  return {
    ...state,
    doors: state.doors.map((d) => (d.id === id ? { ...d, open } : d)),
  };
}

export function toggleDoor(state: SimState, id: string): SimState {
  const door = state.doors.find((d) => d.id === id);
  if (!door) return state;
  return setDoor(state, id, !door.open);
}

function scaleZone(
  state: SimState,
  id: ZoneId,
  patch: Partial<Pick<SimState["zones"][ZoneId], "supplyScale" | "extractScale" | "biasPa">>,
): SimState {
  return {
    ...state,
    zones: { ...state.zones, [id]: { ...state.zones[id], ...patch } },
  };
}
