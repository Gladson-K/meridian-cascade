# Research — envelope honesty between qualifications

## 1. The use case

**One controlled train of rooms that must keep a pressure cascade while people and materials move.**

The reference plant in the console is **Kaveri High-Care, Line 2**, a culture room: low-care corridor, gowning, personnel airlock, high-care. The product being protected is a live culture. A reversal or a soaked gown room is a quality event even when the thermometer on the product still looks fine.

The same physical object — rooms, doors, a filter, a supply fan — shows up in more than one industry:

| Profile | What “wrong” means | When it arrives |
|---|---|---|
| Positive cascade (food high-care, pharma Grade C/D) | Cleaner room no longer above its neighbour | V1, this console |
| Negative isolation (hospital) | The patient room rises above the anteroom | V13 |
| Battery dry-room anteroom | Dew point, with pressure as the secondary hold | V13 |
| Cold-room vestibule | Temperature pull-down after the door, pressure secondary | V13 |

V1 refuses to pretend those are the same limit set. It ships the positive cascade properly instead of a generic “IoT room”.

## 2. What the standards actually ask

These are the clauses the alarm philosophy is written against. They are guidance and GMP expectations, not a claim that this kit is certified to them.

**EU GMP Annex 1 (revised 2022, effective 25 August 2023).** Adjacent rooms of different grades should have a pressure difference of at least **10 Pa**. The figure is a guidance value; a site may justify another number in its contamination control strategy. Pressure differences identified as critical are **continuously monitored and recorded**. A warning should indicate loss of air supply or a fall below the set limit. Where an alarm is delayed so that a door opening is not a nuisance, that delay is **assessed and justified**. Non-critical differentials are still monitored, at an interval the site defines.

**FDA, Guidance for Industry: Sterile Drug Products Produced by Aseptic Processing.** A positive differential on the order of **10 to 15 Pa** (0.04 to 0.06 in. w.g.) between rooms of different classification, doors closed, is the figure repeatedly cited from that guidance. An aseptic room next to unclassified space is commonly held to at least **12.5 Pa**.

**WHO TRS 1044 Annex 2 (GMP for sterile products).** Same family of expectations for sterile HVAC: designed pressure regimes, continuous monitoring where the differential is critical, documented response.

**ISO 14644.** Parts 1 and 2 classify and monitor airborne cleanliness. Part 3 covers the test methods, including differential pressure. Part 4 covers design. Classification is a periodic test. It does not watch the airlock at 02:10.

**ISO 14644-3 instrument note.** Differential-pressure instruments used for the test need a range and resolution that can see a few pascals. A 0–50 Pa instrument that is only checked at zero is not a calibration (see also ordinary metrology practice: several points across the span).

**Food.** FSSC 22000 and ISO/TS 22002-1 zoning (high-care / high-risk) depend on the same idea as a pharma cascade: airflow from the cleaner side toward the less-clean side, and a door discipline that does not collapse it. The kit’s first plant is this case because the physics is identical and the paper-log habit is worse in smaller plants.

**Data integrity.** FDA’s data-integrity guidance and the MHRA/WHO ALCOA+ vocabulary (attributable, legible, contemporaneous, original, accurate, plus complete, consistent, enduring, available) are why a silent probe is a **critical** in V1 and not a gap to be filled in later with a pen. The hash chain itself is specified in V10. V1 already refuses to draw a number it does not have.

**Door force.** Industry HVAC practice treats differentials much above **~37 Pa** across a door as an operability problem: the leaf is hard to open, seals whistle, and people prop the door. V1 raises a watch at that step. It is not an Annex 1 limit.

## 3. How sites fail this, in practice

The instrument on the wall of a small high-care room is often a mechanical gauge with two tubes and a paper log filled in on the hour, or at the end of the shift. That arrangement fails in ways that are independent of brand:

- **The gauge is true and nobody is looking.** Night reversal is discovered at the morning swab or the morning read.
- **The gauge is not true.** One tube holds condensate. The low side was tubed into the wrong room. The two gauges disagree and the operator writes the prettier number.
- **The airlock is used as a corridor.** Both leaves open for a trolley. The differential “recovers” on the gauge because someone closes the doors before they write the log. The exposure is invisible.
- **The filter is the cause.** Loaded HEPA drops supply. The room goes neutral. The investigation starts at the door seals.
- **The log is not contemporaneous.** ALCOA fails even when the room was actually fine, because the record cannot prove it.

None of these need a new law. They need a kit that samples the cascade, the doors, the second probe, and the filter, and that will not invent the minute it missed.

## 4. Why one kit, not a BMS screen

A building-management system can trend a differential if someone paid to map the point. It usually does not:

- know that two particular doors are **the** airlock,
- refuse to average two probes,
- drop a relay when both leaves are open,
- justify its own alarm delay,
- or keep a journal when its server is the thing that failed.

MCK-1 is an instrument with a console. V15 lets a BMS listen. The BMS does not become the record, and it cannot acknowledge.

## 5. Alarm philosophy (V1 numbers)

Delays exist so a person can walk through a door. They are short, named, and tested.

| Rule | Threshold | Hold | Severity |
|---|---|---|---|
| Reversal | Cleaner room under 0.8 Pa above the neighbour, or high-care under 8 Pa | 8 s | Critical |
| Thin margin | Any step under 6 Pa, or corridor under 6 Pa to outside | 12 s | Major |
| Both airlock doors | Leaves `g-a` and `a-h` open together | 3 s | Critical, relay INHIBIT |
| Door dwell | One leaf open | 40 s watch, 90 s major | Watch / major |
| Recovery | After close, step not back inside 3 Pa of the frozen baseline and at least 6 Pa | 75 s | Major |
| Probe split | Primary and witness differ by more than 8 Pa | 12 s | Major |
| Silence | Witness or node heartbeat lost | 10 s | Critical |
| HEPA | 280 Pa watch, 380 Pa major | Immediate on the tap | Watch / major |
| Wet gowning | Gowning at or above 60% RH | 12 s | Major |
| High-care humidity | At or above 65% RH | 20 s | Major |
| Dew margin | Room temperature within 3.5°C of dew point | 15 s | Watch |
| Door force | Any step above 37 Pa | 10 s | Watch |

The relay bit follows reversal or both-doors, once those holds have elapsed. V4 checks that the coil moved. V1 shows the bit the coil will be given.

## 6. Model and what it is for

The console’s demonstration plant integrates a compressible room volume against supply, extract, orifice leaks, and door openings, one second at a time. Supply to high-care is derated as the HEPA differential climbs from a clean 160 Pa toward 520 Pa. It is not CFD. It is accurate enough that the acceptance challenges are about the **rules**, not about a scripted popup:

- quiet hold stays ordered,
- both doors inhibit,
- starved supply reverses,
- a loaded filter is visible before anyone argues about doors,
- a drifted witness is not averaged,
- a silent witness breaks the record,
- a wet outer door wets gowning and does **not** magically wet high-care while the cascade still blows outward,
- a long-open inner door latches dwell and arms recovery on the close edge.

That last point is deliberate. Moisture does not flow upstream through a healthy cascade. A kit that alarms high-care humidity because the car park is raining is lying.

## 7. Disciplines the kit actually uses

| Discipline | Where it shows up |
|---|---|
| HVAC / process | Cascade setpoints, filter tap location, recovery |
| Mechanical | Enclosure, tube slope, door reeds, door force |
| Electronics | Node front-end, ADC, isolation from 24 V |
| Electrical | Relay, fail-safe, bypass key (V4) |
| Firmware | Sample, watchdog, journal (V9) |
| Software | Console, rules, dossier |
| Metrology | Hand pump, multi-point check (V2) |
| Human factors | Severity, delays, no averaging |
| Quality systems | ALCOA, what the dossier may not be used for |
| Industrial engineering | Commissioning order, shift use |
| Materials | Washdown enclosure, tube that does not shed |
| Safety | Relay drops on lost heartbeat (V4); V1 does not claim ISO 13849 |

## 8. What this research will not say

No failure-rate percentage is quoted here. Published “most excursions are door related” figures are usually a vendor’s own installed base. The failure modes above are the ones the standards and the investigation pattern already imply. The acceptance suite checks those modes directly.
