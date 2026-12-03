# Hardware — Meridian Cascade Kit, model MCK-1

The kit is what you carry into the plant. The console is the other half. Neither is the product alone.

## 1. Bill of materials

| SKU | Qty | Name | Notes |
|---|---|---|---|
| MCK-N | 4 | Cascade node | One per zone: corridor, gowning, airlock, high-care |
| MCK-W | 1 | Witness probe | Second pressure only, high-care, different tap |
| MCK-F | 1 | HEPA differential tap | Across the **filter**, never across the fan |
| MCK-D | 3 | Door reed | Corridor/gown, gown/airlock, airlock/high-care |
| MCK-R | 1 | Interlock relay | Fail-safe coil. Feedback contact used properly in V4 |
| MCK-G | 1 | Gateway | Power, time, store-and-forward (journal behaviour is V9) |
| MCK-C | 1 | Calibration hand pump | 0–50 Pa, bleed, reference tee for both high-care probes |
| MCK-K | 1 set | Tube, wall plates, labels | Labels must match the console names |

Spares contract (fleet logic is V14): one extra node, one extra reed, one tube set, per site. The console does not invent a spare count.

## 2. Cascade node (MCK-N)

**Measures**

- Gauge differential pressure, range **−25 to +75 Pa**, resolution **0.1 Pa**. This covers reversal, the 10 Pa guidance band, and the 37 Pa door-force watch with headroom. It is not a duct-static instrument.
- Temperature, 0–40°C, 0.1°C.
- Relative humidity, 10–90%, 1% RH. The dry-room profile (V13) replaces this element; do not pretend a polymer RH sensor is a chilled mirror at −40°C dew point.
- Door contact state, debounced in firmware at 200 ms so a slam is one event.
- Heartbeat, 1 Hz toward the gateway.

**Does not measure:** particles, viable counts, velocity, people. Occupancy on the V1 deck is a modelled headcount. Badges are V5.

**Mechanical**

- Enclosure aimed at IP65 washdown. Smooth, no horizontal tube loop on top.
- Wall plate with the zone name. Mounting height **1.1 m** to the display, outside the door swing, outside the heater plume, outside the hose-down jet.
- Pressure ports: high side to **this** room, low side to the reference (the dirtier neighbour, or outside for the corridor). Tubes **≤ 2 m**, inner diameter specified by the port (4 mm nominal), sloped so condensate runs to a drip and not to the sensor. No U-bend.
- Materials: platinum-cured silicone or the site’s approved equivalent. No tube that sheds into a culture room. Enclosure polymer or coated metal that survives the site detergent. 316 fasteners where the room is hosed.

**Electronics**

- 24 V DC from the gateway, isolated from the sensor ground. Reverse-polarity protected.
- Sensor front-end and ADC on the node so a long tube is the only analogue run. No 0–10 V across a plant.
- Watchdog that drops the heartbeat rather than repeating the last pressure. A stuck value is worse than silence. Silence is already a V1 critical.

**Firmware**

- Sample pressure, temperature, humidity at 1 Hz. The console’s model runs at 1 s for the same reason: door events are seconds, not milliseconds.
- Report the **measured** value. No onboard “correction” that the console cannot see. Bias lives in the calibration record (V2), not in a hidden offset.

## 3. Witness probe (MCK-W)

A second pressure transducer in high-care, teed only during calibration, otherwise on its **own** tap at least 1 m from the primary and not in the same dead corner.

V1 rule: if they differ by more than 8 Pa for 12 s, the alarm is “they disagree”. There is no average on screen, in the dossier, or in the relay. If the witness stops, the record is broken. One probe is not enough to release a review.

## 4. HEPA tap (MCK-F)

High side upstream of the terminal filter, low side downstream, in the same duct. A tap across the fan will rise when the fan works harder and will **not** mean the filter is loaded.

Clean reference in the model is about **140–160 Pa**. Watch at **280 Pa**. Major at **380 Pa**. Supply to the room is derated in the model as differential climbs, because that is what a loaded filter does to the cascade. V6 turns the slope into a day-to-changeout. V1 shows the number and the derate.

## 5. Door reeds (MCK-D)

Magnet on the leaf, switch on the frame, gap **≤ 4 mm** when the door is shut. The airlock pair is the two leaves that must never be open together — not the vision-panel switch, not the holding magnet.

Debounce 200 ms. A door that chatters must not reset the dwell timer.

## 6. Relay (MCK-R)

- Coil de-energised = **INHIBIT** (fail-safe). Energised = PERMIT.
- V1 console computes the bit: INHIBIT when both airlock doors have been open for the hold, or the cascade has been reversed for the hold.
- V4 adds the feedback contact and the rule “heartbeat older than 5 s forces inhibit even if the last bit was PERMIT”.
- The relay may hold a maglock or an indicator or a BMS input. It must not be the only thing keeping a person out of a hazardous machine. This is room integrity, not ISO 13849 machine safety. The hardware file says so on the relay label.

## 7. Gateway (MCK-G)

- 24 V distribution to the nodes, fused per node.
- Time. V9 alarms if the clock steps more than 2 s and stops the chart from interpolating across a gap.
- Store-and-forward sized, in V9, for 14 days at a 2 s sample for one train. V1 can run the console against the model with no gateway at all; that is how the acceptance suite works.
- Ethernet on the plant network. No cloud account is required for V1 through V15. V15’s contract is explicitly local.

## 8. Hand pump (MCK-C)

Range 0–50 Pa. A tee so both high-care probes see the same pressure during commissioning. V2 uses 0, 15, 30, 45 Pa. V1 commissioning uses a single shared zero and a shared mid-scale check, written in the checklist.

## 9. Power and environment

- Nodes and gateway: 0–40°C, non-condensing at the electronics. The cold-vestibule profile (V13) re-rates this. Do not put a V1 node in a −30°C store.
- Supercap, when V9 lands, is sized to **flush the journal**, not to keep displaying a normal room for a shift after the power has gone. A lit screen on a dead AHU is how false normals happen.

## 10. What is intentionally not in the box

- No optical particle counter. Different instrument, different qualification.
- No camera.
- No cloud SIM. If a site wants remote read, it subscribes on its own network (V15).
- No second relay “just in case” that someone can jumper. The bypass, when it exists (V4), is a spring-return key with a reason.

## 11. Disciplines checklist for a design review

Use this in a design review so “all engineering” is a list of decisions, not a slogan.

1. **HVAC** — confirm high side / low side against the pressure diagram before tubes are cut.
2. **Mechanical** — height, swing, slope, IP, detergent.
3. **Materials** — tube and enclosure versus the site chemical list.
4. **Electronics** — range, resolution, isolation, watchdog behaviour on a stuck ADC.
5. **Electrical** — 24 V, fuse, fail-safe coil, no mains in the node.
6. **Firmware** — 1 Hz, no hidden offset, silence rather than a frozen value.
7. **Software** — rules in `limits.ts`, dossier prohibitions, relay bit.
8. **Metrology** — shared reference, points across the span, quarantine rather than average (V2).
9. **Human factors** — critical is rare; delays are visible; titles say what to do.
10. **Quality** — dossier states what it must not support.
11. **Industrial** — commissioning order in SETUP-CRITERIA.md, one train per kit.
12. **Safety** — relay label, lost-heartbeat behaviour, door-force watch so people are not trained to prop a 50 Pa door.
