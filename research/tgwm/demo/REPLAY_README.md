# Public archived replay

Only the allowlisted replay page, styling, scripts and ten archived PNGs are published. No manuscript, private repository links, raw provider responses or private source paths are included. Camera files are preserved byte-for-byte; public data carry image hashes and selected action/usage annotations. Receipt/session IDs and local source paths remain in private provenance.

Public release was authorized by the account holder after confirming usage rights and anonymity compatibility. Original private HOLD records describe earlier reviews and are not altered retroactively. No publication approval is inferred from Git access.

The player re-times five observed action landmarks over 90 seconds. It does not interpolate scene motion. F/G are factual/guarded retrieval, not Flat/Graph. The separate failure panel is trace-only because footage is missing. User-agent playback requests do not invoke a model or Unity.

## What is published

- `replay-data.js` and `replay-data.json` contain identical selected annotations. The JSON download adds no fields to the previously authorized export.
- `frame-manifest.json` records the SHA-256 of each of the ten unchanged camera images.
- The displayed record tables are calculated from those annotations in the browser. F has 9,320 input and 109 output tokens across its five displayed calls; G has 6,153 and 101. These are selected-call totals, not total experiment costs or a causal efficiency comparison.
- The separate trace-only example contains four F actions with no failed acknowledgments, and seven G actions with two failed acknowledgments. F completes and G does not. Failed acknowledgments and task failure are different measurements.
- Playback speed only changes the presentation speed of still frames. It does not change actions, physical state, original timestamps or task outcomes.

## Verification scope

Frame hashes, action annotations, selected usage and recorded terminal outcomes were compared read-only with retained source records during this update. This is a source-consistency check, not an independent simulator replication. The complete private source archive is not part of this release.

The project overview is an explanatory introduction, not a release of manuscript tables, temporal-memory analyses, ALICE findings or subsequent PhysX studies. No publication acceptance, general method superiority, causal gate effect, visual-policy capability or continuous physical learning is asserted here.

## Local checks

From the public repository root, run:

```powershell
python -B research/tgwm/tests/check_site.py
node research/tgwm/tests/replay.test.cjs
```

These check public asset integrity, local page references, interaction boundaries, missing-value handling and annotation consistency. They are software checks, not research trials. Native Edge desktop and 400-pixel responsive-emulation previews were also inspected during the update; physical mobile devices and other browser engines were not tested.

## Playback robustness

The player hides a previous image while the next selected frame loads, and reports a failed image request without replacing it with fabricated footage. Repeated playback ticks do not reassign the same image URL. Playback pauses when the browser reports the tab as hidden. Arrow keys work on the replay's control and step buttons; range and select controls keep their native keyboard behavior. Wide record tables are keyboard-focusable regions for horizontal scrolling.

Episodes were separately executed. This wording does not assert statistical independence of samples or matched memory stores. No scientific annotations, frame bytes or recorded outcomes were changed by these interface improvements.

## Inspecting or sharing a specific action

Use `?step=1#replay` through `?step=5#replay` on the replay URL. The selected-step link updates as the displayed action changes; opening or copying that link returns to the same action landmark. Step numbers are presentation indices, not execution timestamps. Invalid, out-of-range or duplicate step parameters start at the first step.

Each policy panel links to its selected original PNG in a new tab. These links expose the same already-published images, at their original resolution; no new images or research data were added.
