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
- Row 3: project/mode status such as project path, git branch/status, shell mode, stash, and project/mode custom items.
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

The adapter preserves ANSI styling in rendered powerline text for final display, while stripping ANSI only for internal emptiness/comparison checks. It ignores invisible or empty segments, preserves all known upstream segment IDs by grouping them into semantic rows, and keeps unknown/custom segment values as custom items rather than dropping them.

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

### ADR 0002 slice 1: data-backed ASCII emote catalogue

The first ADR 0002 slice keeps avatar behavior in `warden-panel/emote-avatar.ts` but replaces the narrow hardcoded runtime subset with an exported `AsciiEmoteCatalogue` covering every vendored state in `emotes/pi-emote/ascii/fallback.yaml`: `hi`, `idle`, `think`, `talk`, `read`, `write`, `tool`, `failure`, and `compact`.

Existing callers still receive the same default frames for idle/read/write/tool/think. Unknown or missing activities still fall back to idle. The new catalogue export gives later slices a small warden-owned data seam without importing pi-emote internals or widening upstream integration points.

### ADR 0002 slice 2: activity-to-emote state mapping

The second ADR 0002 slice separates activity classification from frame rendering with exported pure helper `classifyEmoteActivity(activity)`. It maps reading, writing/editing, tool/terminal/bash/command, thinking/reasoning, failure/error, compact/context, greeting, and conversational activity to explicit emote states.

`getEmoteAvatarForActivity` now calls the classifier internally, so the existing display path keeps its simple helper while later slices can test state selection independently from frame selection. Blank or ambiguous activity still returns `idle`.

### ADR 0002 slice 3: deterministic frame sequencing

The third ADR 0002 slice adds exported `selectAsciiEmoteFrame(state, selection)` as the deterministic frame-selection seam. List-backed states such as `read`, `write`, and `tool` cycle by injected `sequenceIndex` with wraparound and no timers or animation loops.

Named map-backed states can select variants through `variant`, e.g. `idle.blink` and `think.hard`, while missing variants preserve stable default-frame behavior. Existing single-render callers still use `getEmoteAvatarForActivity(activity)` and therefore receive default frames unless a future caller opts into sequencing.

### ADR 0002 slice 4: talk and transient state behavior

The fourth ADR 0002 slice adds deterministic weighted selection for ASCII `talk` mouth frames. `selectAsciiEmoteFrame("talk", { random })` uses injected random values against pi-emote-inspired weights: close `0.15`, open-small `0.30`, open-medium `0.35`, and open-wide `0.20`. Boundary tests pin exact rollover behavior without requiring identical random sequences to pi-emote.

Greeting, failure, compact, and talk states now render through the same `getEmoteAvatarForActivity(activity)` path as idle/read/write/tool/think. Single-render callers still receive the stable talk default unless they explicitly pass a random source to the frame selector.

### ADR 0002 slice 5: renderer capability seam

The fifth ADR 0002 slice adds `renderEmoteAvatarForActivity(activity, options)` as the avatar renderer seam. It returns a renderer-tagged output object with the classified state and concrete ASCII `lines`, while accepting injected render capabilities, preferred renderer, sequence index, variant, and random source. ASCII remains the default and safe fallback even when image rendering is requested, leaving image-backed output isolated for a later slice.

`renderWardenDisplayLines` now requests avatar output through that seam when explicit `avatarLines` are not supplied. The warden layout still receives plain text lines in ASCII mode, preserving the existing layout contract while allowing tests and future callers to inject capability/selection options without probing the real terminal.

### ADR 0002 slice 6: image-backed rendering path

The sixth ADR 0002 slice adds image-backed renderer output behind the existing capability seam. When callers request `preferredRenderer: "image"` and inject `capabilities.image: true`, `renderEmoteAvatarForActivity` selects a vendored `emotes/pi-emote/default/` PNG path using the mirrored image metadata/asset catalogue, preserving deterministic `sequenceIndex`, `variant`, and weighted talk random behavior. Unsupported image capability still returns ASCII output, so terminals without image support do not receive escape sequences.

Terminal-specific output is isolated in `warden-panel/emote-image-renderer.ts` via `renderKittyImageLine(imagePath)`. Image renderer output includes both Kitty protocol `lines` and `fallbackLines`, keeping ASCII fallback data available while avoiding broad changes to fixed-editor or terminal-split code.

### ADR 0002 slice 7: docs and parity matrix

The seventh ADR 0002 slice updates README avatar docs with the supported state table and pi-emote parity matrix. The docs list `hi`, `idle`, `think`, `talk`, `read`, `write`, `tool`, `failure`, and `compact`, including activity mappings plus ASCII/image support status.

The parity matrix marks implemented seams and behavior, fallback-capable default runtime behavior, and deferred work such as timing-loop animation and byte-for-byte pi-emote internals. Attribution remains explicit: vendored assets come from pi-emote and keep the pi-emote MIT license under `emotes/pi-emote/LICENSE`.

### ADR 0002 slice 8: emote mode command and default image fallback

The eighth ADR 0002 slice adds the preferred emote renderer command surface. `/warden emote default` stores `emote: "default"`, `/warden emote blue` stores `emote: "blue"`, and `/warden emote ascii` stores `emote: "ascii"`; `/powerline emote default|blue|ascii` remain compatibility aliases through the same parser and persistence path.

`emote: "default"` prefers vendored PNG avatars when Kitty image protocol support is detected, while preserving safe ASCII fallback when image support is absent. `emote: "blue"` selects the copied old default PNG profile with the same image-capability fallback rules. `emote: "ascii"` forces ASCII even in image-capable terminals. Terminal support is detected from Kitty/WezTerm/Ghostty terminal identity, and `PI_WARDEN_EMOTE_IMAGES=1|0` can force or disable image output for targeted testing.

The image path selected by `renderEmoteAvatarForActivity` now resolves to an absolute package path before emitting Kitty protocol output, so the runtime does not depend on Pi's current working directory. The setting is parsed from the preferred `warden` config key and preserved by the same compatibility-first write-key behavior used for display mode and presets.

### Startup MCP server listing

pi-warden adds a startup-only `[MCP Servers]` loaded-resource-style section when it can discover MCP JSON config loaded by `pi-mcp-adapter`. Discovery mirrors the adapter's standard source order: user-global `~/.config/mcp/mcp.json`, Pi global `$PI_CODING_AGENT_DIR/mcp.json` or `~/.pi/agent/mcp.json`, project `.mcp.json`, then project `.pi/mcp.json`. It reads `mcpServers` keys with `mcp-servers` fallback, merges names across override layers, and skips invalid or empty files.

The section is injected by wrapping Pi's first `InteractiveMode.showLoadedResources` pass at extension load time rather than editing vendored Pi core files. This keeps the overlay rebase-friendly while allowing exact loaded-resource rendering: `[MCP Servers]` uses the active theme's `mdHeading` color and the server list uses `dim`, with only the same spacer that core loaded-resource sections use.

### Warden fixed four-line status ownership

This slice makes warden mode fully own the fixed status surface instead of rendering Pi's default working/status line above the warden panel. In warden mode, the fixed editor path captures the existing status-container activity text, suppresses the duplicate default status rows, and passes the captured activity into the warden renderer. Legacy powerline mode still renders the existing status container normally.

The warden status card now always returns four rows:

- Row 1: activity/current work text when explicit activity exists, otherwise the idle activity surface.
- Row 2: identity and resource information joined with ` ◈ `.
- Row 3: extension/MCP status, or `⟡ No MCP servers or extension statuses configured ⟡` when no extension status is present.
- Row 4: project information in the default order `path ◈ git ◈ shellMode ◈ stash`.

The old `bashMode` warden text slot was removed because the live shell-state indicator is already represented by `shellMode`. The underlying bash-mode feature remains intact; only the unused warden semantic status field was removed.

### Warden spinner, colors, and separator normalization

The activity seam now composes Pi's spinner/status token with the warden working-vibe text so the spinner appears inside row 4 rather than in a separate default Pi working line. Spinner extraction is ANSI-aware: colored spinner tokens are preserved, an explicit reset prevents color bleed into the vibe text, and status-only activity remains a fallback when no vibe text is available.

Rendered segment colors are preserved end-to-end through `powerline-adapter.ts`; ANSI stripping is limited to visibility/comparison logic. Grouped values and project/status joins now consistently use the big diamond separator ` ◈ ` instead of mixed `·` or `⌁` separators.

The test suite covers the fixed four-row card shape, spinner transfer, colored-spinner no-bleed behavior, ANSI-preserving segment adaptation, extension-status joins, separator normalization, image/avatar fallback behavior, and updated fixed-editor source seams. The current validation gate is `npm test`, with 193 tests passing.

### Warden idle animation and activity-first row

This slice moves the warden activity surface to the top semantic row beside the avatar, so live tool/vibe text is the first thing users see while model/session/project status shifts down. Legacy powerline mode still keeps the separate secondary status rows, but warden mode now suppresses those duplicate rows and fully owns the fixed four-line panel.

Idle warden mode now has two coordinated animation seams:

- `advanceIdleEmoteAnimation` and `createIdleEmoteAnimationState` schedule default pi-emote blinks, including occasional double blinks, while returning deterministic variants for tests and future render loops.
- `advanceIdlePulseAnimation`, `createIdlePulseAnimationState`, and `renderIdlePulseActivity` animate an `Idle` spinner for randomized spin/rest windows, using the render scheduler to request the next frame without inventing explicit work activity.

`createRenderScheduler` now lets earlier animation timers replace slower pending renders while ignoring stale cleared callbacks through a generation guard. This keeps long idle rests from blocking near-term blink or pulse frames and preserves existing render coalescing behavior.

The next idle-image slice extends the idle blink sequence while preserving strict compatibility for existing two-image profiles. Idle image profiles declare frames through their profile `emotes.json`. Existing profiles with only `idle.default: "idle.png"` and `idle.blink: "idle_blink.png"` keep the current two-frame timing: single blink holds the closed frame for 150ms, and double blink uses 150ms closed, 100ms open pause, and 150ms closed. Profiles that add `idle.mid: "idle_mid.png"` opt into a three-frame transition: single blink uses `idle_mid.png` for 45ms, `idle_blink.png` for 35ms, then `idle_mid.png` for 45ms. Double blink uses a varied sequence of 34ms mid, 30ms closed, 45ms mid, 120ms open pause, 40ms mid, 25ms closed, and 40ms mid. Missing `idle.mid` does not approximate with the closed frame; it keeps strict old two-image behavior. The vendored `default` profile may move to the three-image idle sequence, while the `blue` profile remains the old two-image-compatible profile.

The `/warden emote` command surface should include the `blue` profile in addition to `default` and `ascii`. `default` remains the preferred image-capable profile with ASCII fallback, `ascii` keeps forcing the text fallback, and `blue` selects the copied old default PNG profile for users who want the previous two-image visual behavior.

The current slice is covered by focused tests for idle blink timing, double blinks, idle pulse spin/rest behavior, activity-first warden rows, image/ASCII variant selection, and the scheduler replacement path.

### Post-welcome greeting emote

The `post-welcome greeting emote` is a one-shot Hi avatar transition that should run only after the startup welcome UI was actually shown and then dismissed. It must not run while the welcome overlay/header is still visible, and it must not replay on later dismiss paths such as `agent_start` or `tool_call` auto-dismiss after the user is already working.

The implementation now has a small pure lifecycle seam in `warden-panel/post-welcome-greeting.ts`: `createPostWelcomeGreetingState`, `markWelcomeGreetingShown`, `startPostWelcomeGreetingOnDismiss`, and `advancePostWelcomeGreeting`. The state resets per session, records whether the startup welcome overlay actually mounted, starts the `hi` activity only after that shown overlay is dismissed, holds it for 2000ms, and then returns to idle. Dismissals before the overlay mounts mark a guard state instead of playing Hi later.

The integration bridge keeps the Hi surface out of the welcome overlay itself by triggering the greeting after the overlay calls `done()`. It passes explicit dismiss reasons so user/timeout welcome-close paths can start the one-shot greeting, while `agent_start`, `tool_call`, and non-startup session dismiss paths do not replay it after the user is already working. The active greeting activity temporarily takes precedence over tracked working-vibes text in the warden render path.

Upstream pi-emote treats Hi as a held random frame, not a deterministic two-frame animation: on `session_start`, it schedules `animator.transitionTo("hi")` after 500ms; `enterHi()` calls `renderer.showRandomFrame("hi")`; the renderer randomly picks one file from the `hi/` directory, such as `hi1.png` or `hi2.png`; then `holdDuration.hi` (default 2000ms) returns the avatar to idle. pi-warden currently implements the same held-state shape with deterministic lifecycle tests; the existing avatar renderer still selects its normal default Hi frame unless a future image/random-frame selector opts in.

This slice is covered by `tests/post-welcome-greeting.test.ts`, including pre-mount dismissal suppression, shown-overlay dismissal starting Hi, 2000ms expiry back to idle, one-shot replay prevention, and `agent_start`/`tool_call` auto-dismiss ignore behavior.
