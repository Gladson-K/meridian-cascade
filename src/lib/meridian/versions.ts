export interface VersionSpec {
  id: string;
  name: string;
  status: "implemented" | "specified";
  intent: string;
  features: string[];
  hardware: string[];
  software: string[];
  acceptance: string[];
  notClaimed: string[];
  tags: string[];
}

export const VERSIONS: VersionSpec[] = [
  {
    id: "V1",
    name: "Cascade Console",
    status: "implemented",
    intent:
      "Give a high-care room one honest picture of its pressure cascade between annual qualifications: four zones, three doors, a witness probe, a filter tap, and an interlock bit. The reference plant is Kaveri Line 2. The same model is the acceptance suite.",
    features: [
      "Live four-room positive cascade with orifice leakage and HVAC balance",
      "Alarms for reversal, thin margin, both airlock doors, door dwell, recovery, probe split, silence, HEPA load, wet gowning, dew margin, excessive door force",
      "Interlock command bit: PERMIT or INHIBIT",
      "Scenario lab and the same acceptance challenges the test suite runs",
      "Shift ledger with acknowledge, plus a dossier that states what it is not allowed to support",
      "Commissioning checklist and kit bill of materials",
    ],
    hardware: [
      "Four cascade nodes, one witness probe, one HEPA tap, three door reeds, one fail-safe relay, one gateway, one hand pump",
      "V1 console emits the relay bit. The coil is in the kit; proving the wire is a V4 acceptance",
    ],
    software: [
      "Cascade Console in the browser. Demonstration plant runs a deterministic physics model so the kit can be challenged with no room attached",
      "Ledger and checklist stay on this device",
    ],
    acceptance: [
      "Three quiet minutes stay ordered, no critical, relay PERMIT",
      "Both airlock doors: critical and INHIBIT",
      "Supply starve: reversal. Witness drift: split. Witness unplugged: record broken",
      "Loaded HEPA is visible. A propped outer door wets gowning. A long-open inner door latches dwell and arms recovery on close",
    ],
    notClaimed: [
      "Not a particle counter, viable counter, or airflow-velocity rig",
      "Not a batch-release system and not an ISO 14644 qualification",
    ],
    tags: ["sense", "alarm", "dossier"],
  },
  {
    id: "V2",
    name: "Calibration wizard",
    status: "implemented",
    intent:
      "Stop operators averaging two disagreeing magnehelics. V2 turns the hand pump into a procedure: both high-care probes see the same pressure at several points, the console fits a bias and a span, and an out-of-tolerance probe is quarantined instead of displayed.",
    features: [
      "Multi-point check at 0, 15, 30 and 45 Pa against the hand pump",
      "Bias and span stored per probe with the date and the person",
      "Automatic quarantine when residual error exceeds 2 Pa",
      "Certificate page that travels with the dossier",
    ],
    hardware: [
      "No new sensor. The MCK-C hand pump gains a labelled reference port and a bleed valve stop",
      "Optional barometer in the gateway so gauge readings share one atmospheric reference",
    ],
    software: [
      "Least-squares fit, residual plot, quarantine state that forces the V1 split rule into a blocked reading",
    ],
    acceptance: [
      "A probe offset by 10 Pa fails the certificate and disappears from the cascade average — there is still no average",
      "A probe within 1 Pa at all four points passes and the split alarm stays quiet",
    ],
    notClaimed: [
      "Not a ISO 17025 calibration laboratory",
      "Not a substitute for the instrument maker’s factory certificate",
    ],
    tags: ["calibration", "sense"],
  },
  {
    id: "V3",
    name: "Recovery SOP",
    status: "implemented",
    intent:
      "Recovery time is usually a number copied from a design document. V3 measures it. Every door close freezes the pre-open differential and records how long the step takes to return. After enough clean closes, the console proposes a limit. Alarm delay stops being a guess.",
    features: [
      "Per-door recovery curve and percentile (50th, 90th)",
      "Proposed SOP limit from clean history, with a human accept",
      "Separate limits for production and cleaning, because cleaning holds doors open on purpose",
      "Recovery overdue uses the accepted limit instead of the V1 default of 75 s",
    ],
    hardware: ["None. Uses the V1 door reeds and pressure nodes"],
    software: ["History of close events on the gateway. The curve is computed locally so a laptop can commission a room before the site network exists"],
    acceptance: [
      "Ten scripted closes at a known leak produce a 90th percentile within 15% of the measured return",
      "A cleaning-mode close does not tighten the production limit",
    ],
    notClaimed: ["Not a computational fluid dynamics study of the room"],
    tags: ["alarm", "dossier"],
  },
  {
    id: "V4",
    name: "Interlock prove-out",
    status: "implemented",
    intent:
      "V1 calculates INHIBIT. V4 makes the relay earn it. The airlock coil drops on both-doors or on reversal, fails safe on lost power or lost heartbeat, and a bypass key is an audited event rather than a hidden jumper.",
    features: [
      "Relay feedback contact so the console knows the coil actually moved",
      "Bypass key with a reason and an expiry",
      "Fail-safe: heartbeat older than 5 s forces inhibit",
      "Wiring test in the commissioning checklist, now mandatory",
    ],
    hardware: [
      "MCK-R relay with a force-guided feedback contact",
      "Bypass key switch, spring-return, labelled, not a software checkbox",
    ],
    software: ["Command bit and feedback bit are both on the ledger. A disagree is its own critical alarm"],
    acceptance: [
      "Open both leaves: feedback shows inhibited",
      "Pull the gateway lead: coil drops without a software command",
      "Bypass without a reason is refused",
    ],
    notClaimed: ["Not a machine-safety PLC under ISO 13849. The relay protects the room cascade, not a person from a press"],
    tags: ["interlock", "alarm"],
  },
  {
    id: "V5",
    name: "Occupancy beacons",
    status: "specified",
    intent:
      "Headcount on V1 is a number someone typed into the model. V5 is a badge that says who is in gowning and whether they waited. It does not become an access-control system. It answers: did a person enter high-care while recovery was still running?",
    features: [
      "BLE badge dwell in gowning against a minimum gown time",
      "Entry into high-care during recovery raises a specific alarm",
      "No name is required for the alarm. Identity is optional and local",
      "Lost-badge is a watch, not a locked door",
    ],
    hardware: ["Badge beacons, washable, no camera", "One reader in gowning, one inside high-care, aimed so the corridor does not false-count"],
    software: ["Dwell timer per badge. The ledger stores a badge id, not a personnel file"],
    acceptance: [
      "A badge that crosses early during recovery alarms once",
      "A badge that completes gown time and waits for PERMIT does not alarm",
    ],
    notClaimed: ["Not time-and-attendance. Not a substitute for gowning qualification"],
    tags: ["people", "alarm"],
  },
  {
    id: "V6",
    name: "Filter life",
    status: "specified",
    intent:
      "A loaded terminal HEPA starves the clean room and the cascade dies looking like a door problem. V6 binds filter differential to supply derate, estimates days to the changeout limit, and writes a work order instead of another pressure alarm.",
    features: [
      "Filter slope in Pa per day from the F1 tap",
      "Predicted day the differential crosses the site changeout limit",
      "Work-order text: which AHU, which filter, last clean differential",
      "Distinguish fan fault from filter load using fan current if the site provides it",
    ],
    hardware: ["Current tap on the supply fan, optional", "F1 already in the V1 kit"],
    software: ["Slope needs a week of samples before it will predict. Until then it shows the V1 threshold alarm only"],
    acceptance: [
      "A scripted 8 Pa/min climb predicts the major limit within one hour of the scripted crossing",
      "A stable filter does not raise a changeout",
    ],
    notClaimed: ["Not an airflow volume measurement. Derate is inferred from differential, which is what the fan actually feels"],
    tags: ["filter", "prediction"],
  },
  {
    id: "V7",
    name: "Multi-suite balance",
    status: "specified",
    intent:
      "Real plants are not one airlock. A shared corridor feeds several suites, and fixing one room’s extract pulls the neighbour down. V7 solves the whole floor as one coupled cascade and shows which damper to touch first.",
    features: [
      "Up to twelve zones and their doors on one map",
      "Coupled balance: highlight the room whose supply loss explains the others",
      "Per-suite interlock bits, one relay each",
      "Corridor kept as the reference everyone is measured against",
    ],
    hardware: ["More MCK-N nodes. Same gateway until the journal size forces a second"],
    software: ["The V1 orifice model, run for N rooms. The advice is the smallest set of supply/extract changes that restores every step"],
    acceptance: [
      "A two-suite fixture: starving suite B must not be explained as a door fault in suite A",
      "Restoring B’s supply clears both reversals in the model",
    ],
    notClaimed: ["Not a replacement for the TAB contractor’s volume measurements"],
    tags: ["sense", "alarm"],
  },
  {
    id: "V8",
    name: "Exposure minutes",
    status: "specified",
    intent:
      "Pressure is not the only thing that ruins a culture room or a blister line. V8 counts minutes spent outside the humidity and temperature hold, weighted the way mean kinetic temperature weights heat, so a short spike and a long drift do not look the same.",
    features: [
      "Degree-minutes and humidity-minutes per zone",
      "A product profile: dairy culture, blister, or a custom pair of limits",
      "The dossier gains an exposure block next to the pressure block",
      "Reset only by a QA action, not by the operator who caused the spike",
    ],
    hardware: ["None beyond the V1 temperature and humidity elements. Better RH probes can be swapped without a new node"],
    software: ["Exposure accumulators survive a console restart once V9’s journal exists. Until then they survive on the gateway clock"],
    acceptance: [
      "One hour at 10% RH above the limit scores about twice 30 minutes at the same excess",
      "Time inside limits adds nothing",
    ],
    notClaimed: ["Not a shelf-life determination and not a stability study"],
    tags: ["humidity", "dossier"],
  },
  {
    id: "V9",
    name: "Store-and-forward",
    status: "specified",
    intent:
      "A console that goes blank during a network cut is how paper logs make a comeback. Each node keeps a journal. The gateway fills gaps, marks them, and refuses to draw a straight line across a missing hour.",
    features: [
      "Node journal for 14 days at a 2 s sample",
      "Gap markers on the chart and in the dossier",
      "NTP discipline with an alarm when the clock steps more than 2 s",
      "Power-loss flag from the node’s supercap, distinct from a probe fault",
    ],
    hardware: ["Supercap or small cell sized for the journal flush, not for a shift of false normal", "Gateway storage sized for the floor, not a single room"],
    software: ["Hash of each journal page so a gap cannot be backfilled quietly. The stronger chain is V10"],
    acceptance: [
      "Pull the network for 10 minutes: the deck shows a gap, then the samples, in order",
      "Step the clock: an alarm, and the samples keep their device time",
    ],
    notClaimed: ["Not an electronic batch record system"],
    tags: ["integrity", "sense"],
  },
  {
    id: "V10",
    name: "Hash-chained record",
    status: "specified",
    intent:
      "ALCOA+ asks for contemporaneous, original, attributable, enduring records. V10 chains each sample and each acknowledgement so a later edit is visible. It maps the design to the usual Part 11 questions without pretending a browser demo is validated.",
    features: [
      "Hash chain over samples, alarms, acks, and bypasses",
      "Two roles on paper: operator acknowledge, QA void. V10 is the first version that needs accounts",
      "Export that a second console can verify offline",
      "A written Part 11 / Annex 11 mapping: met, partial, or out of scope, line by line",
    ],
    hardware: ["Optional tamper-evident seal on the gateway enclosure"],
    software: ["Accounts arrive with this version, not before. Keys stay on the gateway"],
    acceptance: [
      "Editing one past sample fails verification",
      "An acknowledgement names a person and a time that matches the chain",
    ],
    notClaimed: [
      "Not a validated Part 11 system. The mapping is a design aid for the site’s own validation",
    ],
    tags: ["integrity", "dossier"],
  },
  {
    id: "V11",
    name: "Shift release",
    status: "specified",
    intent:
      "QA should not scroll a night of green. V11 cuts the record on production-order boundaries and shows only the exceptions, the acknowledges, and the open inhibits. A quiet shift is one page.",
    features: [
      "Order or batch window typed or scanned at the start of a run",
      "Exception-only review: alarms, bypasses, gaps, exposure minutes",
      "QA release note stored in the chain. It releases the record, not the product",
      "Side-by-side of two shifts when a room is drifting night to night",
    ],
    hardware: ["Barcode or keyboard. No new instrument"],
    software: ["Release note is an event in the V10 chain. Without V10 it is a signed export file"],
    acceptance: [
      "A quiet simulated shift exports to a single page with an explicit ‘no exceptions’",
      "A shift with one reversal cannot be released until that alarm is acknowledged",
    ],
    notClaimed: ["The release note does not release product. It releases the environmental record for review"],
    tags: ["dossier", "integrity"],
  },
  {
    id: "V12",
    name: "Time to reversal",
    status: "specified",
    intent:
      "By the time reversal alarms, the room has already been wrong for the hold delay. V12 estimates how many minutes the current filter slope and door duty cycle leave before a step falls through 6 Pa, and it says which of the two is eating the margin.",
    features: [
      "Minutes-to-thin and minutes-to-reversal per step",
      "Split of the cause: filter slope versus door-open fraction",
      "A watch when the estimate drops under one shift, long before the V1 critical",
      "The estimate is hidden until it has a day of slope, so it cannot cry wolf on installation day",
    ],
    hardware: ["None"],
    software: ["Uses V3 recovery statistics and V6 filter slope. Refuses to predict without both"],
    acceptance: [
      "A scripted filter climb reaches the watch at least 30 simulated minutes before the critical",
      "A stable day produces no prediction alarm",
    ],
    notClaimed: ["Not a guarantee. It is a maintenance priority, and the screen says so"],
    tags: ["prediction", "filter"],
  },
  {
    id: "V13",
    name: "Profile packs",
    status: "specified",
    intent:
      "The physics is universal. The signs and the limits are not. V13 ships profiles for a positive food or pharma cascade, a negative hospital isolation room, a battery dry-room anteroom judged on dew point, and a cold-room vestibule judged on temperature pull-down. One kit, four limit sets.",
    features: [
      "Positive cascade — the V1 Kaveri profile",
      "Negative isolation — cleaner is the corridor, reversal points the other way",
      "Dry room — dew point is the critical, pressure is the watch",
      "Cold vestibule — temperature recovery replaces pressure recovery as the primary clock",
    ],
    hardware: [
      "Dry-room profile adds a chilled-mirror or a specified polymer dew probe in place of the ordinary RH element",
      "Cold profile rates the node electronics for the vestibule, not for the minus-thirty store",
    ],
    software: ["Profile is chosen at commissioning and written into every dossier. Changing it is a QA event"],
    acceptance: [
      "The same both-doors challenge inhibits on every profile",
      "A dry-room script alarms on dew point before it alarms on pascals",
      "A negative script treats the patient room falling above the anteroom as the reversal",
    ],
    notClaimed: ["A profile is not a regulatory filing for that industry"],
    tags: ["profiles", "humidity", "alarm"],
  },
  {
    id: "V14",
    name: "Fleet",
    status: "specified",
    intent:
      "The second room is where kits go to die: certificates expire quietly and spares are in someone’s drawer. V14 is the fleet view. Every node, its certificate date, its last journal, and whether a spare exists on that site.",
    features: [
      "Certificate expiry watch at 30 days and on the day",
      "Spare count per SKU, entered by the site, not invented",
      "Compare two rooms’ door duty and filter slope without merging their records",
      "A node that has not journaled in a day is red even if yesterday looked perfect",
    ],
    hardware: ["None. Identity is the node serial already on the V1 label"],
    software: ["Multi-site needs the accounts from V10. A single site can run fleet from the gateway alone"],
    acceptance: [
      "A certificate dated yesterday is an alarm today",
      "A silent node is an alarm even when its last sample was in cascade",
    ],
    notClaimed: ["Not an enterprise CMMS. It exports a work order, it does not schedule the technician’s van"],
    tags: ["fleet", "calibration"],
  },
  {
    id: "V15",
    name: "Open cascade contract",
    status: "specified",
    intent:
      "The kit should not have to be the only screen on the wall. V15 publishes a small, versioned contract: zones, steps, alarms, interlock bit, journal gaps. A BMS or SCADA can subscribe. The kit remains the instrument of record. The BMS is a listener.",
    features: [
      "Read-only contract, versioned, with a schema file in the kit",
      "Alarms carry the rule id used since V1 so a listener does not scrape titles",
      "A listener cannot acknowledge and cannot bypass. Those stay on the kit",
      "One reference adapter described for a generic MQTT broker and one for a CSV drop on the gateway",
    ],
    hardware: ["Gateway Ethernet. No cloud account required for the contract to function on a plant network"],
    software: ["Schema, examples, and a contract test that fails the build if a V1 rule id disappears"],
    acceptance: [
      "The both-doors challenge appears on the listener with rule id dual-door and severity critical",
      "An acknowledgement attempt on the listener is rejected",
      "A gap from V9 is a gap in the contract, not a repeated last value",
    ],
    notClaimed: [
      "Not an open invitation to write setpoints back into the AHU",
      "Not a claim that every BMS vendor has a native driver",
    ],
    tags: ["protocol", "integrity"],
  },
];

export const MAP_ROWS = [
  { tag: "sense", label: "Sense the room" },
  { tag: "alarm", label: "Alarm with a delay you can justify" },
  { tag: "interlock", label: "Inhibit the airlock" },
  { tag: "people", label: "People and gown time" },
  { tag: "filter", label: "Filter and AHU" },
  { tag: "humidity", label: "Humidity and dew" },
  { tag: "calibration", label: "Calibration" },
  { tag: "integrity", label: "Record integrity" },
  { tag: "dossier", label: "Dossier and review" },
  { tag: "prediction", label: "Predict the loss" },
  { tag: "profiles", label: "Other room types" },
  { tag: "fleet", label: "Many rooms" },
  { tag: "protocol", label: "Talk to the BMS" },
] as const;
