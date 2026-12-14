# Docs

Specs are the source of truth for behavior: code follows the spec, not the other way round. For the project overview, rules and setup, see the [root README](../README.md).

## Layout

```
GLOSSARY.md               domain terms (root of the repo)
docs/
  adr/                    decisions that are surprising or hard to reverse
  agents/                 config for the agent skills (issue tracker, labels, domain docs)
  dots-and-boxes/         the shipped product
    requirements.md       numbered rules (MV-2, END-3, …) with acceptance criteria
    design.md             how it's built, plus the visual draft
    design-canvas/        Claude Design source files (*.dc.html, canvas.json)
  features/
    <feature>.md          feature spec for new work (problem, user stories, decisions)
  store/                  Play Store listings, images and publishing notes
```

## Workflow

1. **Shape the idea**: `/grill-with-docs` interviews the idea and updates `GLOSSARY.md` and `docs/adr/` as terms and decisions settle.
2. **Spec**: `/to-spec` writes `docs/features/<feature>.md` and publishes the same spec as a GitHub issue. User stories carry stable IDs (for example `CM-3`).
3. **Tickets**: `/to-tickets` splits the spec into GitHub sub-issues with blocking links. Tickets are the task list; there is no `tasks.md`.
4. **Build**: `/implement` per ticket (test-first with `/tdd`, then `/code-review`), and `/pr` for the pull request.
5. **Design and store images (last step, before the PR is marked ready)**: at the end of a feature or issue's scope, if anything visible changed, update the design canvas (local `design-canvas/*.dc.html` and the remote canvas) to match the shipped UI, run `npm run store:screenshots`, then review and commit the images.

Rules:
- If behavior needs to change, update the spec first, then the code. Shipped behavior is described in `docs/dots-and-boxes/requirements.md`.
- Reference requirement or story IDs in commit messages (for example, `feat(MV-4): highlight valid start dots`).

## Index

| Feature | Status | Docs |
| --- | --- | --- |
| Dots and Boxes (gameplay, mobile, rules, languages) | Shipped | [requirements](dots-and-boxes/requirements.md) · [design](dots-and-boxes/design.md) |
| Visual refresh and installable app (PWA) | Shipped (#33, device QA #31 passed) | [spec](features/visual-refresh.md) · [requirements TH, HD, PWA, RL](dots-and-boxes/requirements.md#th-look-and-theme) · [design](dots-and-boxes/design.md#visual-refresh-vr-152) |
| Versus computer game mode | Shipped (#21, browser QA #19 passed) | [spec](features/computer-opponent.md) · [requirements VC](dots-and-boxes/requirements.md#vc-versus-computer) · [design](dots-and-boxes/design.md#versus-computer-vc-126) |
| UI polish and rename to Dots and Boxes: Connected | Spec agreed | [spec](features/ui-polish.md) |
| Android release on Google Play | Shipped 2026-12-13 (#51, #60): [live on Google Play](https://play.google.com/store/apps/details?id=app.dotsandboxes) | [spec](features/android-release.md) · [requirements AR](dots-and-boxes/requirements.md#ar-android-app) |
| Short name, game goal and a lighter header | Shipped (#67) | [spec](features/short-name-and-goal.md) · [requirements HD, RL, I18N](dots-and-boxes/requirements.md) · [design](dots-and-boxes/design.md#short-name-goal-and-lighter-header-2026-11-19-67) |
| Screen polish (Start, Play and Back buttons, rules panel header, step following) | Spec agreed (#109) | [spec](features/screen-polish.md) |
| Welcome screen and six languages | Shipped (#97); Play listings and their release notes still open (#94, #95) | [spec](features/welcome-and-languages.md) · [requirements WL, LG](dots-and-boxes/requirements.md#wl-welcome) · [design](dots-and-boxes/design.md#welcome-2026-11-23-89) |
| Search visibility (SEO: prerendered English Welcome, head tags, sitemap, Search Console) | Shipped (#117); Search Console verification (SV-8) and the Play link (SV-9, off until production) still open | [spec](features/search-visibility.md) · [requirements SV](dots-and-boxes/requirements.md#sv-search-visibility) |
| Game history (last 20 results, read-only final board) | Shipped (#127) | [spec](features/game-history.md) · [requirements HS](dots-and-boxes/requirements.md#hs-game-history) · [design](dots-and-boxes/design.md#game-history-2026-12-01-127) |
| Returning players (Settings on launch after Start, History from the result, History cards, docs in `features/`) | Shipped (#138) | [spec](features/returning-players.md) · [requirements WL, HS](dots-and-boxes/requirements.md#wl-welcome) · [design](dots-and-boxes/design.md#returning-players-2026-12-03-138) |
| Remembered settings and the extra turn (classic rule, computer runs, draw-again hint) | Shipped (#147) | [spec](features/remembered-settings-and-extra-turn.md) · [requirements TR, VC, WL](dots-and-boxes/requirements.md#tr-turns) · [ADR-0004](adr/0004-claiming-a-square-earns-another-turn.md) · [design](dots-and-boxes/design.md#remembered-settings-and-the-extra-turn-2026-12-10-147) |
| Turn rule setting (Extra turn or One line each, in both game modes) | Shipped (#156) | [spec](features/turn-rule-setting.md) · [ADR-0005](adr/0005-turn-rule-is-a-setting.md) · [design](dots-and-boxes/design.md#turn-rule-setting-2026-12-11-156) |
