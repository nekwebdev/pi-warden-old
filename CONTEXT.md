# pi-warden Context

## Glossary

### pi-warden

A Pi agent package derived from `nicobailon/pi-powerline-footer`, renamed and productized as `pi-warden`.

The package keeps the upstream extension's structural features and layout capabilities, including the fixed editor cluster, editor stash, bash mode, welcome UI, working vibes, git/context/thinking status data, shortcuts, and configurable status/layout options.

pi-warden uses a compatibility-first rename. The package identity, repository, README, and preferred extension language should use `pi-warden` / `warden panel`, while existing pi-powerline-footer command and config names remain valid compatibility aliases where practical.

### upstream base

`nicobailon/pi-powerline-footer` is the upstream base. pi-warden should be structured so that changes from this upstream can be rebased or merged regularly with minimal conflict.

pi-warden uses a new repository with `origin` pointing at the pi-warden repo and an `upstream` remote pointing at `https://github.com/nicobailon/pi-powerline-footer.git`. The first real code commit should import pi-powerline-footer as-is, so later pi-warden commits are visibly layered on top of the upstream base.

### warden panel

The warden panel is pi-warden's replacement visual surface for the current powerline/status rows. It adds an avatar-led, pi-emote-inspired status panel while preserving pi-powerline-footer's underlying functions and layout options.

The warden panel integrates into the editor/fixed editor cluster where the current powerline status text is displayed and replaces that visual text surface. It is not a separate floating widget by default.

The original powerline visual style remains available as a compatibility/fallback display mode, but new pi-warden installs default to the warden panel. This gives users and developers a safe fallback when terminal rendering or panel behavior needs comparison against upstream-like visuals.

The default layout places the avatar on the left and text/status content on the right. Existing powerline/status segment data should feed the right-side text/status area rather than remain as colored powerline blocks.

The right-side text/status content maps all original pi-powerline-footer segments into a compact multi-line status card. The default target is 3 to 4 text lines, with the final line reserved for the working-vibes message/activity text.

The default row model is semantic rather than pure powerline wrapping:

- Row 1: identity/capability such as model, provider when available, thinking level, and auto-compact status.
- Row 2: session/resource status such as context usage, tokens, cost, subscription state, and context-like custom items.
- Row 3: project/mode status such as git branch/status, stash, bash mode, shell mode, and project/mode custom items.
- Row 4: working vibes/current activity such as loading, current tool, or themed vibe text.

Existing powerline preset membership and segment availability remain the source of truth. The semantic row renderer decides how selected segments are grouped. A future `preset-wrap` display mode may preserve original segment order more literally if needed.

The panel may reuse selected ideas and code from `cgxeiji/pi-emote`, especially avatar rendering, avatar state transitions, terminal image/ASCII fallback support, and a different textual status display beside or near the avatar.

pi-emote-derived code and assets should be vendored into pi-warden rather than used as a second extension or imported through unstable internals. Vendored avatar code should live in a clearly separated overlay area such as `emote/` or `warden-panel/emote/`, with attribution and MIT license notices preserved.

### footer

"Footer" is a user-facing shorthand inherited from pi-powerline-footer. Internally, pi-warden should treat the new visual surface as the warden panel rather than a simple bottom footer, because the current upstream implementation uses fixed editor/status rows and widgets rather than a conventional rendered footer.

## Design Constraints

- Keep pi-warden rebasing-friendly against `nicobailon/pi-powerline-footer`.
- Use a thin-overlay strategy over the upstream base.
- Preserve upstream file names, structure, formatting, and behavior as much as practical.
- Avoid broad rewrites, mechanical reformatting, or moving upstream code unless there is a strong integration reason.
- Put pi-warden-specific behavior in small additive modules where possible, for example `warden-panel/`, `emote/`, or `assets/`.
- Touch upstream files only at narrow integration seams.
- Prefer tiny hook points or adapter calls over replacing large upstream function bodies.
- Keep upstream feature behavior intact unless explicitly replaced by the warden panel.
- Use pi-emote as an inspiration and selective code source for avatar behavior, not as an independent side-by-side extension by default.
- Keep commits separated so future rebases can distinguish upstream import, package rename, warden panel additions, and avatar integration.

## Implementation Slices

### Warden semantic status-card renderer

The first warden panel code slice is a pure renderer that maps selected powerline segment values into the semantic 3 to 4 line status card. This slice intentionally does not include avatar rendering or terminal image protocol work yet.

The renderer should be testable without Pi TUI integration. It should accept segment-like values and current activity/working-vibes text, then return rows for identity/capability, session/resource, project/mode, and optional activity/vibe.

### Powerline segment adapter

The next code slice is a pure adapter that converts existing pi-powerline-footer rendered segment outputs into the warden status-card input shape. This keeps the first integration seam narrow: existing upstream segment rendering can stay intact while the warden panel consumes a semantic adapter output.

The adapter should strip ANSI styling from rendered powerline text, ignore invisible or empty segments, preserve all known upstream segment IDs by grouping them into semantic rows, and keep unknown/custom segment values as custom items rather than dropping them.

### Warden panel layout renderer

The next code slice is a pure layout renderer that combines avatar lines on the left with semantic status-card rows on the right. This slice still does not integrate with Pi's fixed editor UI and does not include terminal image protocol rendering.

The layout renderer should be testable without Pi TUI integration. It should accept avatar text/placeholder lines, status rows, terminal width, and avatar width, then return rows where the avatar occupies the left column and status text occupies the right column with truncation for narrow widths.

### Display-mode seam

The first upstream integration seam routes existing responsive powerline output through a display-mode function. The seam defaults to legacy powerline mode, so current behavior remains unchanged, but the same call path can render warden rows from captured rendered segment outputs when a future config switch enables `warden` mode.

### Warden display config surface

The next slice adds the smallest settings surface for choosing the display renderer. `powerline.displayMode` accepts `"powerline"` or `"warden"`, normalizes whitespace/case, and falls back to `"powerline"` for invalid or missing values.

This slice intentionally does not add command UX yet. It only lets existing settings parsing feed the display-mode seam through `config.displayMode`, preserving legacy powerline as the conservative default while making warden mode manually selectable for targeted testing.

### Warden display command UX

The next slice wires the existing `/powerline` command surface to the display-mode seam. `/powerline display warden`, `/powerline display powerline`, and the alias form `/powerline display-mode ...` update `config.displayMode`, reset the layout cache, rerender the custom editor surface, and persist `powerline.displayMode` while preserving existing object settings or converting legacy string preset settings into object settings.

This keeps the compatibility-first command namespace rather than introducing a separate `/warden` command yet. A future alias can be added after the panel behavior is stable.

### Warden activity/vibes seam

The next slice tracks Pi's working-message setter so warden mode can use the same generated working-vibes/current-activity text as the final semantic status row. The helper stores the latest non-blank working message, clears it when Pi resets the working message, and forwards all calls to the original UI setter.

`renderWardenDisplayLines` now receives this tracked activity from the fixed editor render seam. Legacy powerline mode ignores it, while warden mode displays it through the existing status-card activity row.

### Default warden mode

The next slice aligns implementation with ADR 0001 by making `warden` the default parsed/display mode for pi-warden installs. Missing or invalid `powerline.displayMode` values now normalize to `warden`, while explicit `"powerline"` remains the fallback/compatibility opt-in.

The lower-level display seam still defaults to legacy powerline when called without a mode, preserving a safe internal fallback for tests and direct consumers.

### pi-emote avatar vendor baseline

The next slice vendors the pi-emote MIT license, default PNG emote set, and ASCII fallback assets under `emotes/pi-emote/`. The default warden avatar now uses pi-emote-derived ASCII idle/read/write/tool/think frames instead of the earlier placeholder glyph.

This is still the text/ASCII baseline. Terminal image protocol rendering and animated frame transitions remain future work, but the repository now carries the pi-emote avatar assets and attribution required by ADR 0001.

### Preferred `/warden` command alias

The next slice adds the preferred pi-warden command surface while preserving `/powerline` compatibility. `/warden warden` and `/warden powerline` switch display modes through the same persistence path as `/powerline display ...`.

This satisfies the ADR direction that new `warden` command surfaces can become the preferred interface without removing existing powerline aliases.

### Preferred `warden` config key

The next slice completes the compatibility-first config rename. Startup and per-session settings parsing now prefer `warden` settings and fall back to `powerline` compatibility settings when `warden` is absent.

Command persistence writes to an existing `warden` key first, preserves an existing `powerline` key for compatibility-only installs, and creates `warden` for new config files. This lets the preferred pi-warden config surface exist without breaking old pi-powerline-footer settings.
