# ADR 0002: Bring pi-emote runtime behavior into the warden avatar path incrementally

## Status

Accepted

## Context

ADR 0001 decided that pi-warden should vendor selected `cgxeiji/pi-emote` code/assets instead of running pi-emote as a separate extension or importing unstable internals. The repository now includes the pi-emote MIT license, PNG profile assets, emote metadata, and ASCII fallback assets under `emotes/pi-emote/`.

The current runtime implementation is intentionally smaller than full pi-emote behavior:

- `warden-panel/emote-avatar.ts` embeds a small ASCII-frame subset directly in TypeScript.
- The implemented runtime states are `idle`, `read`, `write`, `tool`, and `think`.
- Activity mapping is keyword based and returns a single ASCII frame per render.
- The warden layout accepts avatar text lines and renders them beside the status card.
- Terminal image protocol rendering is not implemented in the warden avatar path.

The vendored assets expose more behavior than the runtime currently uses:

- ASCII fallback states include `hi`, `idle.default`, `idle.blink`, `think.default`, `think.hard`, weighted-style `talk` mouth frames, `read`, `write`, `tool`, `failure`, and `compact`.
- PNG metadata includes image-backed `idle`, `think`, and weighted `talk` frames, with profile-specific metadata such as optional `idle.mid` for three-frame idle blink sequences.
- The current runtime does not parse the vendored metadata as data, does not cycle frames, does not model weighted talk behavior, and does not choose between image and ASCII renderers based on terminal capability.

pi-warden should reach practical pi-emote runtime parity without violating ADR 0001's thin-overlay constraint. The integration must remain rebase-friendly against `nicobailon/pi-powerline-footer` and must keep upstream status/powerline behavior available as a fallback.

## Decision

pi-warden will pursue pi-emote parity through a small warden-owned avatar runtime, not by embedding pi-emote as a second Pi extension.

The avatar runtime will be data driven from the vendored pi-emote assets where practical. Hardcoded frame subsets in `warden-panel/emote-avatar.ts` are acceptable only as a temporary baseline; new behavior should prefer loaders/adapters that read or mirror the vendored asset model from `emotes/pi-emote/`.

The parity target is practical behavior parity for the integrated warden panel, not byte-for-byte reproduction of pi-emote internals. The warden avatar path should support:

- all vendored ASCII fallback states: `hi`, `idle`, `think`, `talk`, `read`, `write`, `tool`, `failure`, and `compact`
- named variants where available, such as `idle.blink` and `think.hard`
- multi-frame cycling for list-based states such as `read`, `write`, and `tool`
- weighted talk-mouth selection for talk states, matching pi-emote's intent without requiring identical random sequences
- a renderer abstraction that can choose ASCII fallback first and later support image-backed rendering
- explicit terminal-capability detection or injected render capability for image protocol support
- deterministic tests for state selection, frame sequencing, weighted selection boundaries, and fallback behavior

Implementation will be split into vertical slices so each step is independently testable and keeps integration seams narrow.

### Slice 1: data-backed ASCII emote catalogue

Add a pure avatar catalogue module that represents the vendored ASCII states as data instead of scattering frames inside render logic.

Acceptance criteria:

- Every state in `emotes/pi-emote/ascii/fallback.yaml` has a corresponding catalogue entry.
- Existing idle/read/write/tool/think behavior remains unchanged for callers.
- Missing or unknown activity states fall back to idle.
- Tests prove the catalogue covers the known vendored states.

### Slice 2: activity-to-emote state mapping

Separate activity classification from frame rendering.

Acceptance criteria:

- Reading, writing, tool/terminal, thinking, failure/error, compact/context, greeting, and conversational activity map to explicit emote states.
- Classification is pure and testable.
- Ambiguous or empty activity falls back to idle.
- The existing warden display path can keep calling a simple helper while using the new classifier internally.

### Slice 3: deterministic frame sequencing

Introduce a frame selector that can return one frame from a state using injected sequencing inputs.

Acceptance criteria:

- List-based states can cycle through frames deterministically in tests.
- Named states can select variants such as blink/hard without losing default behavior.
- Existing single-render callers still receive a stable default frame unless they opt into sequencing.
- No timers or long-lived animation loops are added in this slice.

### Slice 4: talk and transient state behavior

Model the conversational/transient pi-emote behaviors needed by the warden panel.

Acceptance criteria:

- Talk states support the vendored mouth-frame variants.
- Weighted selection is deterministic when supplied a test random source.
- Greeting/failure/compact states render through the same avatar path as idle/read/write/tool/think.
- Tests cover the boundary values for weighted talk-frame selection.

### Slice 5: renderer capability seam

Add a renderer abstraction that separates avatar state selection from concrete output format.

Acceptance criteria:

- The warden panel can request avatar output without knowing whether it is ASCII or image-backed.
- ASCII remains the default and safe fallback.
- The abstraction can be tested with injected capabilities rather than probing the real terminal in pure unit tests.
- The existing layout renderer still receives text lines for ASCII mode.

### Slice 6: image-backed rendering path

Add image-backed rendering only after the ASCII and capability seams are stable.

Acceptance criteria:

- Image-backed rendering uses vendored `emotes/pi-emote/<profile>/` assets and metadata.
- Unsupported terminals fall back to ASCII with no broken escape output.
- The implementation avoids broad changes to upstream fixed-editor or terminal-split code.
- Tests cover renderer selection and fallback; any terminal-specific escape output is isolated in a small module.

### Slice 7: docs and parity matrix

Document the supported emote states and remaining intentional differences from pi-emote.

Acceptance criteria:

- README or a dedicated docs page lists supported avatar states.
- A parity matrix identifies implemented, fallback-only, and intentionally deferred behavior.
- Attribution to pi-emote remains visible for vendored assets and adapted behavior.

## Consequences

Benefits:

- pi-warden can reach full practical avatar behavior without running a competing UI extension.
- The warden panel keeps a small, testable integration seam.
- ASCII behavior becomes complete before terminal image complexity is introduced.
- Terminal image support can be added without destabilizing status-card rendering or config compatibility.
- The vendored pi-emote assets remain the source of truth for available states.

Costs:

- pi-warden will maintain a small avatar runtime adapter instead of directly using pi-emote internals.
- Full visual parity is incremental; current releases may expose only ASCII fallback behavior until image rendering lands.
- Weighted/randomized and animated behavior require deterministic seams to remain testable.
- Image protocol support may vary by terminal and must stay optional.

## Alternatives considered

### Run pi-emote as a second extension

This would provide pi-emote behavior more directly, but it conflicts with the integrated warden panel goal and risks two independent UI surfaces competing for terminal/editor space.

### Import pi-emote internals directly

This would reduce short-term code, but pi-emote is not exposed as a stable library API for pi-warden. Importing internals would make pi-warden brittle and harder to package.

### Keep only the current ASCII subset

This keeps implementation simple, but it leaves vendored states unused and does not satisfy the intended pi-emote-inspired avatar behavior from ADR 0001.

### Implement image rendering first

This would chase the most visible behavior early, but terminal image protocol work is higher risk. Completing the ASCII catalogue, state mapping, and renderer seam first gives image rendering a stable fallback path.
