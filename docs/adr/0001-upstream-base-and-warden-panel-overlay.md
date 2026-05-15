# ADR 0001: Use pi-powerline-footer as upstream base with a thin warden panel overlay

## Status

Accepted

## Context

pi-warden is a new Pi agent package that should bundle and reshape features from existing Pi packages.

The primary upstream is `nicobailon/pi-powerline-footer`. It already contains the hard integration surfaces pi-warden needs:

- fixed editor cluster
- editor stash
- bash mode
- welcome UI
- working vibes
- git/context/thinking status data
- shortcuts
- configurable status/layout options

The desired pi-warden product identity is different from pi-powerline-footer. The main visual change is replacing the current powerline/status text surface with an avatar-led warden panel inspired by `cgxeiji/pi-emote`.

The package should continue to benefit from future pi-powerline-footer fixes and features. That makes upstream rebase/merge friendliness a first-class constraint.

`cgxeiji/pi-emote` provides useful avatar behavior and terminal rendering ideas, but it is currently a Pi extension rather than a stable reusable library API. Running it as a separate extension would also conflict with the goal of an integrated warden panel.

## Decision

pi-warden will be a new repository, not primarily a GitHub fork relationship, with:

- `origin` pointing at the pi-warden repository
- `upstream` pointing at `https://github.com/nicobailon/pi-powerline-footer.git`
- the first real code commit importing pi-powerline-footer as-is

pi-warden-specific behavior will be implemented as a thin overlay on top of the upstream base.

The overlay strategy means:

- preserve upstream file names, structure, formatting, and behavior as much as practical
- avoid broad rewrites, mechanical reformatting, or moving upstream code
- add pi-warden-specific modules in clearly separated areas such as `warden-panel/`, `emote/`, or `assets/`
- touch upstream files only at narrow integration seams
- prefer hook points or adapter calls over replacing large upstream function bodies
- keep commits separated so rebases can distinguish upstream import, metadata rename, warden panel additions, and avatar integration

pi-warden will use a compatibility-first rename:

- package identity, README, repository, and preferred UI language use `pi-warden` and `warden panel`
- existing pi-powerline-footer command/config names remain valid aliases where practical
- new `/warden` command and `warden` config surfaces can become the preferred interface
- existing `/powerline` command and `powerline` config compatibility should remain unless deliberately removed later

The warden panel will be the default visual mode for new pi-warden installs. The original powerline visual style remains available as a compatibility/fallback mode.

The warden panel integrates into the editor/fixed editor cluster where the current powerline status text is displayed. It is not a separate floating widget by default.

Default panel layout:

- avatar on the left
- text/status on the right
- right-side text maps all original pi-powerline-footer segments into a compact 3 to 4 line status card
- final line is reserved for working vibes/current activity text
- semantic row grouping is the default, while segment membership remains driven by the selected upstream/powerline preset

pi-emote-derived code and assets will be vendored into pi-warden under a clearly separated overlay area. Attribution and MIT license notices must be preserved.

## Consequences

Benefits:

- pi-warden can regularly rebase or merge from pi-powerline-footer upstream.
- The package gets a distinct product identity without losing upstream behavior.
- The original powerline mode remains useful for fallback, debugging, and comparison.
- The avatar and status panel can be integrated coherently instead of running two UI extensions side by side.
- Vendoring pi-emote pieces avoids relying on unstable extension internals.

Costs:

- Some upstream terminology such as `powerline` will remain internally for compatibility and rebase safety.
- The codebase will contain vendored third-party avatar code/assets that must be tracked for attribution and updates.
- Narrow integration seams must be maintained carefully during upstream rebases.
- The warden panel renderer must preserve all original segment information while changing the visual grouping.

## Alternatives considered

### GitHub fork relationship

A direct GitHub fork would make upstream tracking visible in GitHub's UI, but pi-warden has a different product identity and package name. A new repo with an explicit upstream remote keeps the product identity clean while still supporting upstream rebases.

### Full rewrite around a cleaner pi-warden architecture

A rewrite could produce cleaner internal names and architecture, but would make it much harder to absorb pi-powerline-footer fixes and features.

### Install pi-powerline-footer and pi-emote side by side

This would be easier initially, but it would not create a coherent warden panel. It would also risk conflicts between independent UI surfaces.

### Depend on pi-emote as a package/library

pi-emote is not currently exposed as a stable library API for this purpose. Importing its internals would be brittle. Vendoring selected code/assets gives pi-warden control over the integrated rendering path while preserving attribution.
