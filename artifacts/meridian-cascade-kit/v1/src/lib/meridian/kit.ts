import type { CheckItem } from "./types.ts";

export interface BomItem {
  sku: string;
  name: string;
  qty: string;
  discipline: string;
  role: string;
}

export const BOM: BomItem[] = [
  { sku: "MCK-N", name: "Cascade node", qty: "4", discipline: "Electronics / firmware", role: "Gauge pressure, temperature, humidity, door, heartbeat" },
  { sku: "MCK-W", name: "Witness probe", qty: "1", discipline: "Measurement", role: "Second high-care pressure, different tap" },
  { sku: "MCK-F", name: "HEPA ΔP tap", qty: "1", discipline: "HVAC", role: "Differential across the terminal filter, not the fan" },
  { sku: "MCK-D", name: "Door contact", qty: "3", discipline: "Mechanical", role: "Reed, IP65, both airlock leaves plus the outer door" },
  { sku: "MCK-R", name: "Interlock relay", qty: "1", discipline: "Electrical", role: "Fail-safe inhibit coil. V1 emits the command bit" },
  { sku: "MCK-G", name: "Gateway", qty: "1", discipline: "Software / networks", role: "Store-and-forward. Full journal arrives in V9" },
  { sku: "MCK-C", name: "Calibration hand pump", qty: "1", discipline: "Metrology", role: "Commission both high-care probes on one reference" },
  { sku: "MCK-K", name: "Tube, plates, labels", qty: "1 set", discipline: "Mechanical", role: "High side to the room, low side to the reference, sloped" },
];

export function defaultChecks(): CheckItem[] {
  return [
    {
      id: "height",
      title: "Nodes at 1.1 m, out of the door swing",
      detail: "Not above a heater, not in a washdown jet, not behind a trolley park.",
      done: false,
    },
    {
      id: "tubes",
      title: "Tubes ≤ 2 m and sloped",
      detail: "High side in the cleaner room. No loop that can hold condensate.",
      done: false,
    },
    {
      id: "zero",
      title: "Both high-care probes zeroed together",
      detail: "Doors closed, AHU stable 15 min, one hand pump, both readings.",
      done: false,
    },
    {
      id: "reeds",
      title: "Door reeds close within 4 mm",
      detail: "Airlock pair identified as the interlock leaves, not the vision panel.",
      done: false,
    },
    {
      id: "hepa",
      title: "F1 is across the filter",
      detail: "A tap across the fan will call a healthy filter dead, or hide a loaded one.",
      done: false,
    },
    {
      id: "hold",
      title: "Ten quiet minutes",
      detail: "Doors closed. Cascade stays ordered. Relay bit stays PERMIT.",
      done: false,
    },
    {
      id: "bypass",
      title: "Both-doors challenge",
      detail: "Open the airlock pair. Critical and INHIBIT inside a few seconds.",
      done: false,
    },
    {
      id: "split",
      title: "Witness challenge",
      detail: "Bias or unplug the witness. Split, or silence. Never an average.",
      done: false,
    },
    {
      id: "labels",
      title: "Labels match the console",
      detail: "Room names on the wall plates are the room names on the deck.",
      done: false,
    },
    {
      id: "dossier",
      title: "One dossier filed",
      detail: "Export a dossier from the ledger and keep it with the commissioning pack.",
      done: false,
    },
  ];
}
