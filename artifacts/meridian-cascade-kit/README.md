# Meridian Cascade Kit (MCK-1)

Fieldline Instruments — hardware and software for the hours **between** cleanroom qualifications.

The reference use case is one high-care train:

**outside → low-care corridor → gowning → personnel airlock → high-care**

That train is how a culture room, a Grade C suite, or a high-care food line keeps dirtier air out. The same kit later grows profiles for negative isolation, dry rooms, and cold vestibules (V13). V1 is the positive cascade, implemented and challenged.

## What is wrong in this room

Annual ISO 14644 or GMP qualification says the room was right on a Tuesday. The failures that spoil product happen on the other days:

1. Both airlock doors open during a shift change, so the lock is just a corridor.
2. Terminal HEPA loads, supply falls, high-care drops through the airlock. It looks like “the door”.
3. One magnehelic drifts. People average it with the other by eye.
4. A probe or a logger goes silent and the paper log is filled in at the end of the shift.
5. The outer door is propped in wet weather. Gowning soaks. People carry that into the room.
6. A door is left ajar past the recovery the SOP assumed.
7. Door differential climbs so high the leaf is hard to open and the seal whistles (sites are told to stay under about 37 Pa for that reason).

EU GMP Annex 1 (2022, in force August 2023) gives **10 Pa** as a guidance value between adjacent grades and expects **critical differentials to be monitored and recorded continuously**, with a warning on loss of supply or loss of differential. Alarm delays, if used so a door swing is not a deviation, have to be justified. FDA aseptic-processing guidance points at **10 to 15 Pa** between classifications with doors closed. WHO TRS 1044 Annex 2 is in the same band.

MCK-1 does not replace that qualification. It is the instrument that tells the truth until the next one.

## What you are looking at

| Piece | Where |
|---|---|
| Cascade Console v1 | The running application |
| Research | [RESEARCH.md](RESEARCH.md) |
| Hardware, all disciplines | [HARDWARE-KIT.md](HARDWARE-KIT.md) |
| Setup and commissioning | [SETUP-CRITERIA.md](SETUP-CRITERIA.md) |
| Software architecture | [ARCHITECTURE.md](ARCHITECTURE.md) |
| Feature map | [FEATURE-MAP.md](FEATURE-MAP.md) |
| Versions 1–15 | [versions/](versions/) |
| Container | [DOCKER.md](DOCKER.md) |
| What was actually run | [TEST-REPORT.md](TEST-REPORT.md) |

V1 source for the domain engine is under `v1/src/lib/meridian/`. The console in the pack’s `v1/` tree is the application that image builds.

## Honest limits

- Not a particle counter, viable counter, or velocity rig.
- Not a batch-release decision.
- Not a validated 21 CFR Part 11 system. The chain that could support that design is V10, and even then the site validates it.
- The demonstration plant is a deterministic physics model of the kit, so every challenge can be repeated without a room. A live node speaks the same readings the model already displays: pascals, °C, %RH, door, heartbeat, filter differential, relay bit.
