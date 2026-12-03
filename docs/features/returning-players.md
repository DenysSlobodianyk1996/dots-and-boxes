# Returning players: spec

Terms follow [GLOSSARY.md](../../GLOSSARY.md). User stories carry IDs **RP-n** for commits. Shipped rules this changes: WL-1, WL-11/WL-12 (Welcome on launch), SP-7 and AR-3 (Android back), SV-6 (pre-paint script), HS-9 (History's Back), HS-17 and the result panel's actions (UP-6), HS-31 (expanded header style) in [requirements](../dots-and-boxes/requirements.md).

**Status**: Shipped (#138, tasks #139–#144). Agreed in a grilling session on 2026-12-03, from two tester notes and two of the owner's own items, all in one scope. The rule changes are folded into [requirements](../dots-and-boxes/requirements.md) (WL-1, WL-11, SP-7, AR-3, SV-6, HS-9, HS-31, UP-6) and the design canvas into [design](../dots-and-boxes/design.md#returning-players-2026-12-03-138); where they differ from this spec, they win.

## Problem Statement

Four small frictions, all felt by someone who has played before:

- **Welcome every launch.** A tester: "the Welcome and How to Play screen appears when I reopen the app … returning players might appreciate an option to skip it." Someone who knows the game taps Start every time before they can set up a game.
- **No way to History from a finished game.** A tester: "it might be useful to have a 'View Game History' button on the finished-game screen. At present, I have to return to the Welcome or Settings screen to access History."
- **Where does an expanded result end?** In History, the expanded result's board and result card sit straight on the page background. Scrolling down a long board, the next header is the only hint that the content ended, and it doesn't stand out from the content above it.
- **Too many folders in `docs/`.** Thirteen folders, nine of which hold one `spec.md` each, so the folder list says little and the product docs get lost among them.

## Solution

- Once a player has pressed **Start** on Welcome, the app remembers it. From then on a launch that would open Welcome opens **Settings** instead. Welcome is still one tap away (Home, Settings' Back), and the how-to-play demo stays in the rules panel.
- The finished game's result panel gets a **History** button. It ends the finished game (it's already in History) and opens History with that game on top, expanded.
- History's Back becomes a **Settings** button: it always leads to Settings, wherever History was opened from.
- The expanded result in History becomes **one card**: an accent outline around the header and its content, the header keeping its soft accent fill, the content on the calm surface color of a collapsed header.
- Feature specs move into one flat folder, `docs/features/<feature>.md`. The shipped product docs stay in `docs/dots-and-boxes/`.
- At the end, the whole design canvas is checked against the app and brought in line (for example, the result panel's buttons are on top in the app but at the bottom on the canvas).

## User Stories

### Skipping Welcome

1. **RP-1**: As a returning player, I want the app to open on Settings once I've pressed Start on Welcome before, so that I can set up a game without passing through Welcome every time.
2. **RP-2**: As a first-time player, I want the app to open on Welcome until I press Start, so that I see how to play before my first game.
3. **RP-3**: As a returning player, I want a saved game to still open the game on launch, so that skipping Welcome changes nothing about resuming.
4. **RP-4**: As a returning player, I want the header's Home button and Settings' Back button to still open Welcome, so that I can watch the demo again whenever I like.
5. **RP-5**: As a returning player on Android whose app opened straight on Settings, I want the back button on Settings to close the app, so that I don't land on the Welcome screen I skipped on my way out.
6. **RP-6**: As a returning player on Android who opened Welcome in this session (through Home or Back), I want the back button on Settings to return to Welcome as it does today, so that back still retraces my steps.
7. **RP-7**: As a returning player on the web, I want the address to read `/settings` when the app skipped Welcome, so that a reload keeps me there and browser Back doesn't show Welcome.
8. **RP-8**: As a returning player on the web, I want no flash of the prerendered Welcome before Settings appears, so that the skip looks instant.
9. **RP-9**: As a player who opens an address other than the root (`/settings`, `/history`, `/privacy-policy`, `/game`), I want it to open as today, so that only a launch at the root is redirected.
10. **RP-10**: As a player who updates the app, I want Welcome once more on the first launch after the update and the skip from then on, so that the change is gentle (no remembered Start yet).

### History from a finished game

11. **RP-11**: As a player who has just finished a game, I want a History button in the result panel, so that I can look back at past games without going through Welcome or Settings.
12. **RP-12**: As that player, I want History to open with the game I just finished on top and expanded, so that I see it in context.
13. **RP-13**: As that player, I want the finished game cleared when I open History from it, so that the app doesn't bounce me back to a finished board later (the game is already kept in History).
14. **RP-14**: As that player, I want browser Back and Android back from History to go to the screen before the game (usually Settings), not to an empty game address that bounces to Welcome, so that back makes sense.
15. **RP-15**: As a player on a phone, I want the result panel's three buttons to fit without wrapping or clipping at 320 px in every language, so that the panel stays tidy.

### History's Settings button

16. **RP-16**: As a player on History, I want a Settings button where Back was, always leading to Settings, so that from History I go straight to setting up the next game.
17. **RP-17**: As a player on History, I want browser Back and Android back to keep stepping back to where I came from, so that system back still behaves as it does everywhere else.

### The expanded result as a card

18. **RP-18**: As a player scrolling an expanded result in History, I want its header and content framed by one accent outline, so that I can see where its content ends and the next result begins.
19. **RP-19**: As a player, I want the expanded header to keep its soft accent fill and the content to sit on the surface color of a collapsed header, with a thin divider between them and no shadow, so that the card stands out without disturbing the board.
20. **RP-20**: As a player, I want the card to look right in light and dark themes and to animate open and closed as today (instantly with reduced motion), so that nothing else about the accordion changes.

### Docs

21. **RP-21**: As a contributor, I want feature specs as single files in `docs/features/`, so that `docs/` has a handful of folders whose names say what they hold.
22. **RP-22**: As a contributor, I want every link to a moved spec (docs, `CLAUDE.md`, READMEs, specs, the index) to keep working, so that nothing points at a missing file.

### Design sync

23. **RP-23**: As the owner, I want every board in the design canvas (local and remote) checked against the running app and fixed, so that the canvas shows the app as it is, including today's drift such as the result panel's button order.
24. **RP-24**: As the owner, I want the store images regenerated, so that History's shot shows the new card and the game-over shots show the History button.

## Implementation Decisions

### Skipping Welcome (RP-1..RP-10)

- New storage key `WELCOME_SEEN` (in the existing storage keys), written `true` when Start is pressed. Nothing else writes it; nothing clears it.
- The skip happens **only at launch**: on the app's first navigation, when it lands on the root address, there's no started game saved (a saved game opens instead, and Welcome then counts as not skipped) and `WELCOME_SEEN` is set, the address is **replaced** with `/settings`. In-app navigation to Welcome (Home, Settings' Back, `backToWelcome()`) is never redirected. The decision belongs in the router setup or `Page.vue`'s screen choice, whichever keeps the "first navigation" check in one place. The app should remember, for this session, whether the launch skipped Welcome and whether Welcome has been shown since.
- Android back (SP-7, AR-3): on Settings, if the launch skipped Welcome and Welcome hasn't been shown since, back exits the app (`App.exitApp()`); otherwise it goes to Welcome as today. Home and Settings' Back still go to Welcome. Because the launch replaced `/` with `/settings`, `backToWelcome()` replaces the address (no history step), so browser Back from Welcome still doesn't reopen Settings.
- SV-6: the pre-paint script that hides the prerendered Welcome also hides it when `WELCOME_SEEN` is set. It reads the same key name as the app (from the storage keys, not a copy).
- Rules updated in requirements: WL-1 (a launch at `/` opens Welcome only until Start was pressed once), WL-11 (Start remembers it), SP-7/AR-3 (exit from a skipped-to Settings), SV-6.

### History from a finished game (RP-11..RP-15)

- The result panel (not read-only) gains a third, secondary **History** button, below Rematch and Settings: full width under the two-column row on phones, last in the stack from `sm`. Its label is the History screen's title message (as the header button's is), with the existing history icon if it fits the button style.
- It emits a new event. The game screen cancels any computer turn and ends the finished game the way the result's Settings does (`reset()`, which also clears `CURRENT_GAME`); the page then **replaces** `/game` with `/settings`, as it does after Settings, and **pushes** `/history` on top, in the same task so Settings never paints. Back from History therefore lands on Settings, the screen before the game, even after a launch that skipped Welcome (where nothing is behind `/game`). History opens with the newest result expanded (HS-25), which is that game.
- Check the three buttons at 320 px in German (the longest strings).

### History's Settings button (RP-16, RP-17)

- History's Back button becomes **Settings**: the same label message as the result panel's Settings, a secondary button in the same place in the sticky top section (HS-34), and it **pushes** `/settings` from wherever History was opened, except when the previous entry is `/settings` (History opened from Settings or from a finished game): then it steps back to it, so Settings' Home and Back still step back to Welcome and leave no way forward to Settings (SP-6). It no longer uses `leaveScreen()`. No finished game can be saved while on History (RP-13), so `/settings` never bounces to the game.
- Browser and Android back from History stay as today (`leaveScreen()`, `LEAVABLE_SCREENS`). HS-9 is rewritten accordingly.
- Focus moves to Settings' heading, as Home and Back move it (WL-11).

### The expanded result as a card (RP-18..RP-20)

- The expanded item (header plus content) is wrapped in one rounded card: `border-accent` 1px all round, `rounded-xl`, no shadow. The header inside keeps `bg-accent-soft` and loses its own border; a 1px `border-border` (or accent) divider separates it from the content. The content's background is `bg-surface` (a collapsed header's color), with padding so the board and result card don't touch the outline.
- Collapsed headers are unchanged. The height animation, timings and reduced motion (HS-27, HS-29) are unchanged. The outline must not jump while the content collapses: it collapses with the content. Only theme tokens; nothing that breaks the Chrome 88 floor (AR-21).
- The board's `beside`/width calculation must allow for the card's padding and border so a 10 × 10 board still fits without horizontal scroll at 320 px.
- HS-31's "expanded header keeps the chosen style" becomes "the expanded result is a card"; folded into requirements.

### Docs (RP-21, RP-22)

- Each `docs/<feature>/spec.md` that is a feature spec moves to `docs/features/<feature>.md` with `git mv`: `android-release`, `computer-opponent`, `game-history`, `screen-polish`, `search-visibility`, `short-name-and-goal`, `ui-polish`, `visual-refresh`, `welcome-and-languages`. `docs/dots-and-boxes/` (requirements, design, design canvas), `adr/`, `agents/` and `store/` stay. Result: `adr/`, `agents/`, `dots-and-boxes/`, `features/`, `store/`.
- The folder depth doesn't change, so links to `../../GLOSSARY.md` and `../dots-and-boxes/…` inside the moved files keep working; links between specs (`../<feature>/spec.md`) become `./<feature>.md`. Fix those, and every link into them from `docs/README.md` (layout block and index), `CLAUDE.md`, the root README, `docs/dots-and-boxes/*`, `docs/store/*` and `scripts/`. A grep for `docs/<feature>/spec.md` and `<feature>/spec.md` must come back empty.
- `docs/README.md`'s layout and workflow say new specs are written to `docs/features/<feature>.md`; `CLAUDE.md`'s Specs paragraph says the same. GitHub issue bodies that link old paths are left alone (they point at a commit's tree).

### Design sync (RP-23, RP-24)

- Last step (docs/README workflow step 5): go board by board through `docs/dots-and-boxes/design-canvas/*.dc.html` and `design.md`, compare with the running app at the board's size and theme, and fix every difference (button order and placement, labels, header buttons, History card, the History button on the result). Then replace the remote canvas's embedded files with the local ones and republish to the same URL. Then `npm run store:screenshots`, review and commit.

## Testing Decisions

- One seam, the existing one: the whole app mounted with `mountGamePage` and driven through `src/test/game-page.ts`, which stays the only place that knows the DOM. A relaunch is a second `mountGamePage` on the same storage.
- Driver additions: press the result panel's History button; press History's Settings button; read which screen is shown (exists).
- Cases:
  - First launch at `/` shows Welcome; after Start and a relaunch at `/`, Settings is shown and the address is `/settings` (RP-1, RP-2, RP-7). Relaunch with a saved game shows the game (RP-3). Relaunch at `/history` or `/privacy-policy` opens those (RP-9). Home from a skipped-to Settings shows Welcome and isn't redirected (RP-4).
  - Android back (existing Capacitor `vi.mock` setup, `startNative()`): on a skipped-to Settings it calls `exitApp()` (RP-5); after Home then Start, back on Settings goes to Welcome (RP-6).
  - Result panel History: shown only on a finished game, not read-only; pressing it shows History with the just-finished game expanded, `CURRENT_GAME` cleared, and a relaunch opens Welcome or Settings, not the game (RP-11..RP-13). The address after it is `/history` and the previous entry is `/settings`; back from it shows Settings, after a normal launch and after one that skipped Welcome (RP-14, via router history as the existing back specs check it).
  - History's Settings: from History opened on Welcome, Settings and a finished game, pressing it shows Settings (RP-16). Android back from History still returns to where it was opened (RP-17).
  - The pre-paint script: `scripts/__tests__/prerendered-welcome.spec.ts` (or the script's own spec) checks that `WELCOME_SEEN` hides the prerendered Welcome (RP-8).
- Not checkable in jsdom: the card's look, divider, padding and outline during the animation, the three buttons at 320 px, and the board still fitting at 320 px inside the card (RP-15, RP-18..RP-20). Check by eye at 320 × 568, 360 × 640 and a desktop width, both themes, German, and on an Android build.
- Docs move: a grep for the old paths, and opening the moved specs' links (RP-22).
- Prior art: the History accordion specs, the game-flow and Welcome specs, the Android back-button spec.

## Out of Scope

- A setting to turn the skip off, or to reset `WELCOME_SEEN`.
- A History button on the game screen while a game is being played, or in the header on the game screen.
- Keeping a finished game after opening History from it (no Rematch after History).
- Changes to what a History header shows, to the accordion's behavior, or to the result card's content.
- Rewriting GitHub issue bodies that link the old spec paths.

## Further Notes

- Tracked as one parent issue with sub-issues. The docs move goes first so later commits write to the new layout.
- At the end, fold RP-1..RP-20's rule changes into requirements (WL-1, WL-11, SP-7, AR-3, SV-6, HS-9, HS-31, UP-6) and add this spec to the docs index.
