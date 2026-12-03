# Setup criteria — one train, before it is trusted

Do these in order. Skipping to the software is how the tubes end up reversed and the console is then blamed.

The console checklist is the same list. Tick it there when the step is done on the wall, not when you have read it.

## 1. Pressure diagram first

Draw the four rooms and the three doors. Write the design step you intend, in pascals, doors closed. For a positive high-care train the intent in this kit is:

| Boundary | Intent |
|---|---|
| Corridor vs outside | about 12 Pa |
| Gowning vs corridor | about 10 Pa |
| Airlock vs gowning | about 11 Pa |
| High-care vs airlock | about 12 Pa |

Annex 1’s guidance value between **different grades** is 10 Pa. If two of your rooms are the same grade, write the number you actually justified. Do not leave the kit on a default that fights the site CCS.

Mark which two leaves are the airlock pair. If you cannot point at them, do not mount reeds yet.

## 2. Mounting

| Criterion | Accept | Reject |
|---|---|---|
| Height to node display | 1.1 m ± 0.1 m | Above a heater, inside a door swing, behind a parked trolley |
| Washdown | Out of the direct jet | Enclosure used as a hose target |
| Labels | Same words as the console | “Room 3” on the wall and “High-care” on the screen |
| Witness tap | ≥ 1 m from the primary, not the same corner | Teed permanently into the primary tube |

## 3. Tubes

- High side in the cleaner room of that step. Low side in the reference.
- Length ≤ 2 m. If the room forces a longer run, move the node. Do not “just extend”.
- Continuous slope to a drip point. No U-bend, no high loop above the node.
- Both ends labelled with the room, not with “H” and “L” alone.
- After any detergent wash, blow the tubes and re-zero. A slug of water is a 10 Pa lie.

**Accept:** with both ports open to the same room, the node reads within 0.5 Pa of zero after 30 s.

**Reject:** it does not, or it drifts more than 1 Pa in five minutes with both ports commoned. That node does not go on the wall.

## 4. Doors

- Reed gap ≤ 4 mm when the leaf is latched, not when someone is pushing it.
- Open the leaf 20 mm: the console must show Open. Close it: Closed, once, not a chatter of ten events.
- Identify the airlock pair in the console (`Gown / airlock` and `Airlock / high-care`). A reed on the wrong leaf makes the inhibit bit meaningless.

## 5. Filter tap

- Confirm with the HVAC drawing that F1 is across the **terminal filter**.
- Fan-running, filter clean: record the as-found differential on the commissioning sheet. The kit’s watch (280 Pa) and major (380 Pa) are starting points. If the filter’s own final resistance is different, write the site’s number next to them and change the limit when V6 exists. In V1, if your clean differential is already 300 Pa, you are looking at the wrong tap or a filter that is already due.

## 6. Quiet hold (software and room together)

Doors closed. AHU in the production state, not the setback state. Wait 15 minutes for the real room, or run **Quiet hold** in the lab if you are on the demonstration plant.

**Accept**

- Steps stay at or above 6 Pa.
- No critical alarm.
- Relay bit stays PERMIT.
- Witness and primary within 8 Pa.

**Reject:** any reversal, any silence, any split. Fix tubes or the AHU before anyone is trained on the screen.

## 7. Challenges (the room, then the lab)

Do these on the real reeds if the room exists. The lab runs the same logic on the model so a factory acceptance can happen before shipment.

| # | Action | Accept |
|---|---|---|
| 1 | Open both airlock leaves | Critical `dual-door` and relay **INHIBIT** within a few seconds (hold is 3 s) |
| 2 | Close them | INHIBIT clears once the rule clears. Recovery may run. That is not a failure |
| 3 | Leave the high-care leaf open | Watch by 40 s, major by 90 s |
| 4 | Close it after a long open | Recovery arms. If the step is not back within 75 s, major |
| 5 | Unplug the witness, or offset it with the hand pump by ~14 Pa | Silence **or** split. Never a single averaged number |
| 6 | Prop the outer door on a wet day, or run **Monsoon door propped** | Gowning humidity rises. High-care does not alarm just because the corridor is wet, if the cascade still blows out |

On a real AHU, a supply-starve challenge is done with the HVAC technician, not by pulling a wire on a node. Expect high-care to fall through the airlock and a reversal after the 8 s hold. If it does not, the extract is not what you think it is.

## 8. People

- The person who mounted the tubes is not the only person who accepts the quiet hold. A second person reads the console against the diagram.
- Export one dossier from the ledger and put it in the commissioning pack. The file says it is not a batch release. Leave that sentence in.
- Train the shift on three sentences: **INHIBIT means do not use the airlock as a corridor.** **Two pressures that disagree means stop, not average.** **A blank probe is a broken record, write nothing in its place.**

## 9. Network and time

V1 demonstration needs neither. On a plant:

- Gateway on the plant Ethernet, fixed address, documented.
- Clock within 2 s of the site source before you trust a timestamp. The alarm for a stepped clock is V9; do not wait for V9 to set the clock on day one.
- No inbound exposure to the public internet. V15 is a local contract.

## 10. Done

The train is in service when section 6 passes, section 7’s both-doors and witness challenges pass, labels match, and the dossier is filed. Particle classification, viable monitoring, and velocity are separate instruments on separate days. This kit does not sign those.
