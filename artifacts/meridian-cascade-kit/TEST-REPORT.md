# Test report — Cascade Console v1

Generated when the engineering pack was built.

## Domain suite

```
TAP version 13
# Subtest: dew point at 20°C / 50% RH is near 9°C
ok 1 - dew point at 20°C / 50% RH is near 9°C
  ---
  duration_ms: 1.056692
  type: 'test'
  ...
# Subtest: nominal cascade holds for three minutes
ok 2 - nominal cascade holds for three minutes
  ---
  duration_ms: 10.875637
  type: 'test'
  ...
# Subtest: both airlock doors raise a critical and inhibit
ok 3 - both airlock doors raise a critical and inhibit
  ---
  duration_ms: 0.792777
  type: 'test'
  ...
# Subtest: supply starve reverses the cascade
ok 4 - supply starve reverses the cascade
  ---
  duration_ms: 1.92036
  type: 'test'
  ...
# Subtest: end-of-life HEPA is visible before the room is lost
ok 5 - end-of-life HEPA is visible before the room is lost
  ---
  duration_ms: 0.561167
  type: 'test'
  ...
# Subtest: a drifted witness is not averaged away
ok 6 - a drifted witness is not averaged away
  ---
  duration_ms: 1.283372
  type: 'test'
  ...
# Subtest: a silent witness breaks the record
ok 7 - a silent witness breaks the record
  ---
  duration_ms: 1.077673
  type: 'test'
  ...
# Subtest: a propped gown door in monsoon weather wets gowning
ok 8 - a propped gown door in monsoon weather wets gowning
  ---
  duration_ms: 3.701322
  type: 'test'
  ...
# Subtest: an ajar high-care door latches dwell
ok 9 - an ajar high-care door latches dwell
  ---
  duration_ms: 2.654749
  type: 'test'
  ...
# Subtest: closing a long-open door arms recovery
ok 10 - closing a long-open door arms recovery
  ---
  duration_ms: 1.934525
  type: 'test'
  ...
# Subtest: dossier names the plant and a live alarm
ok 11 - dossier names the plant and a live alarm
  ---
  duration_ms: 1.076103
  type: 'test'
  ...
# Subtest: initial state is deterministic
ok 12 - initial state is deterministic
  ---
  duration_ms: 0.234748
  type: 'test'
  ...
1..12
# tests 12
# suites 0
# pass 12
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 145.881781
```

## Container

Docker was not installed in the environment that built this pack. The domain suite above is the end-to-end check of the kit rules. The image definition in v1/ is the same production build.

## What passed means

- Quiet hold stays ordered for three minutes, relay PERMIT.
- Both airlock doors go critical and INHIBIT.
- Starved high-care supply reverses the cascade.
- A loaded HEPA is visible.
- A witness offset by 14 Pa splits. A silent witness breaks the record.
- A propped outer door in monsoon weather wets gowning.
- An ajar high-care door latches dwell and arms recovery when it closes.
- The dossier names the plant, the inhibit bit, and the prohibition on using it as a batch release.
