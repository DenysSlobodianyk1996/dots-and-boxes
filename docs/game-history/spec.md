# Game history: spec

Terms follow [GLOSSARY.md](../../GLOSSARY.md). User stories carry IDs **HS-n** for commits. Shipped rules this changes: HD-1 and HD-2 (header buttons and name; HD-5 unchanged), AR-3 (Android back order) and FT-1 (footer) in [requirements](../dots-and-boxes/requirements.md) and the [Android release spec](../android-release/spec.md).

**Status**: Shipped (#127, tasks #128–#130). Agreed in a grilling session on 2026-12-01, with a UI prototype on the `prototype/game-history` branch (commit `590a9d8`). The shipped rules are HS-1..HS-23 in [requirements](../dots-and-boxes/requirements.md#hs-game-history); where they differ from this spec, they win (for example, on a wide screen History sits in a centred column).

## Problem Statement

A game disappears when it ends. Once the result card is dismissed with Rematch or Settings, nobody can see who won the last few games, by how much, or what the board looked like. Families and friends who play several games in a row on one phone have no way to look back at them, and a game that was stopped halfway leaves no trace at all.

## Solution

The app keeps the **last 20 results** on the device. A history button in the header on Welcome and Settings opens a **History** screen. It lists the results newest first, each with the date, both players in their colors, the score, the winner (or Draw) and whether the game was stopped. Choosing a result shows its final board, read-only, next to its result card. On a phone the board sits above the list, and on a wide screen the list is on the left and the board and result card to its right. The list has its own capped height and scrolls inside it. Choosing another result scrolls back up so its board is in view.

Nothing leaves the device: results live in the browser's or app's own storage, like the saved game.

## User Stories

### Saving results

1. **HS-1**: As a player, I want every game that ends (all squares filled, or stopped with Stop) saved as a result, so that I can look back at it later.
2. **HS-2**: As a player, I want a game stopped before any line was drawn left out, so that the history isn't cluttered with empty boards.
3. **HS-3**: As a player, I want only the last 20 results kept, the oldest dropped when a 21st arrives, so that the history stays short and the device's storage small.
4. **HS-4**: As a player, I want each Rematch's game to be its own result, so that a series of games shows up game by game.
5. **HS-5**: As a player, I want reopening the app on a finished game's result card not to save that game again, so that each game appears once.
6. **HS-6**: As a player, I want the history kept across reloads and app restarts, and the app to keep working if the saved history is missing or unreadable, so that history never gets in the way of playing.
7. **HS-7**: As a player, I want a result to keep the whole final game (players, their colors, size, game mode, difficulty, every line and owned square, and why it ended) plus when it ended, so that its board can be shown exactly as it was.

### Opening History

8. **HS-8**: As a player on Welcome or Settings, I want a round history button in the header, so that I can open History before a game.
9. **HS-23**: As a player on Settings on a narrow phone, I want the header's buttons to keep their size and nothing to be clipped, so that the extra button doesn't break the header.
10. **HS-9**: As a player on History, I want a Back button, and browser Back and Android's back button, to return to where I came from, so that History behaves like the privacy screen.
11. **HS-10**: As a player with no results yet, I want a short message saying finished games will appear here, so that an empty History isn't confusing.

### The list

12. **HS-11**: As a player, I want results listed newest first, so that the game I just played is on top.
13. **HS-12**: As a player, I want each row to show the date and time in my language, both players' names with their color dots, the score as `5 : 3`, a trophy by the winner or "Draw", the board size, "vs Computer · Easy/Normal" for computer games, and a "Stopped" tag for stopped games, so that I can tell results apart at a glance.
14. **HS-13**: As a player, I want the computer player shown under its translated name with the robot icon, as in a game, so that history matches the game screen.
15. **HS-14**: As a player, I want the list's height capped at about 400–500 px and scrolling inside itself, so that the board and the list fit together on screen.

### Viewing a result

16. **HS-15**: As a player, I want the newest result selected when History opens, so that I see a board straight away.
17. **HS-16**: As a player, I want the selected result's final board shown read-only, with its lines and owned squares in the players' colors, so that I can see how the game ended without being able to play on it.
18. **HS-17**: As a player, I want the selected result's result card (trophy or robot, the winner or Draw, the score, completed or stopped) and its score list next to the board, without Rematch or Settings, so that I see who won the way I'm used to.
19. **HS-18**: As a player on a phone, I want the board and result card above the list, so that the board is the first thing I see; on a wide screen, I want the list on the left and the board and result card to its right, with the list staying put whichever board size is chosen, so that I can go through the results without the list moving.
20. **HS-19**: As a player, I want choosing another result to scroll up to its board (smoothly unless the device asks for reduced motion), so that I never have to look for it.
21. **HS-20**: As a player using a keyboard or screen reader, I want each row to be a button that says which result is selected, so that I can move through the history without a mouse.

### Languages and look

22. **HS-21**: As a player, I want every History text in all six languages, so that it matches the rest of the app.
23. **HS-22**: As a player, I want History to follow the light and dark themes, so that it looks like the rest of the app.

## Implementation Decisions

### Storage (HS-1..HS-7)

- A new **game history** module owns the results: it reads the list, adds a result, and is the only code that knows the storage key, the cap of 20 and the order. It goes through the existing storage service under a new `GAME_HISTORY` key in localStorage. IndexedDB was considered and rejected: a result is a few KB (a 10 × 10 board has 220 lines), 20 of them stay far below localStorage's limit, and the existing synchronous storage service, its tests and its behavior on Android already fit.
- Stored shape: an array, newest first, of `{ id, endedAt, game }`, where `game` is the whole game as it's already saved under `CURRENT_GAME`, and `endedAt` is an ISO date. Each `game` is rehydrated through the existing game constructor, so old and new fields keep working as the model grows. `id` is unique per result and serves as the list's key.
- A missing, unparseable or non-array value reads as an empty history. An entry that fails to rehydrate, or whose game isn't a started, finished game, is skipped, and the next write drops it, so it never counts toward the cap of 20. A failed write (storage full) is swallowed: the game goes on and the history just doesn't grow.
- Recording happens when a game goes from playing to finished in the app (completed or stopped), from the game screen, not on load. A game restored already finished doesn't fire it (HS-5). Rematch starts a new game, so its end is a new result (HS-4). A game with no lines is not recorded (HS-2).
- The model gains no field. The time the game ended is stored next to the game in the history entry.

### Opening History (HS-8..HS-10)

- New route `/history` (name `history`), a page built on the app's screen wrapper, so it scrolls inside the shell like every other page.
- The header's history button shows **on Welcome and Settings**, not on the game screen. It sits before the theme button (after Home on Settings). The icon is Material Symbols Rounded "history", an inline SVG icon component like the other icons. Its label is the History screen's title, through the same message, so the two can't drift apart.
- HD-2 change (HS-23): with Home and History, Settings has five 44 px buttons (HD-5), which leaves the game's name about 20 px at 320 px. So on Settings, below 360 px wide, the game's name is hidden on screen. It stays in the header as the accessible text (screen-reader only), and the logo stays. Everywhere else HD-2 is unchanged. If a check at 320 px in German shows Welcome's four buttons don't leave the name room for two lines either, Welcome may hide it the same way on the smallest screens. Check this at 320 px in German (the longest name). Fold the change into HD-2 when the feature ships.
- Back works like the privacy screen's: step back in the browser history when there is one, otherwise go to Welcome. The privacy screen's helper becomes a shared "leave this screen" helper rather than a second copy. In the Android back order (AR-3), History sits next to the privacy screen: back from History returns. The footer (FT-1) is unchanged, and History has no footer.
- Opening and leaving History remove the button that had focus, so focus moves to the new screen's heading, as Start and Home move it (WL-11). Opening the app on `/history` leaves focus alone (WL-1).
- The privacy policy's "What stays on your device" names the last 20 results next to the current game (PV-1).
- Empty state: one short line in all six languages and nothing else.

### The page (HS-11..HS-20)

- Layout, as settled with the prototype (variant A, rearranged): one column on phones, with the detail (board, then the result card) above the list. From the breakpoint where the game screen already puts its side panel next to the board, it becomes two columns: on a wide screen, the list on the left and the board and result card to its right. The detail takes the rest of the width, so the list doesn't move when a board of another size is chosen. The list is capped at about 448 px (within the agreed 400–500 px) and scrolls inside itself.
- Choosing a row selects it and brings the detail's top into view in whichever area scrolls. That's the screen's main area on phones and on wide screens if the page is taller than the screen. Smooth scrolling is used unless the device prefers reduced motion. Focus stays on the row.
- The board is the existing game board, locked: no valid-start highlights, no selected dot, clicks ignored. Its sizing already adapts to the available width.
- The result card and score list are the existing result panel, shown without its Rematch and Settings actions. It gains a read-only option instead of being copied. Its wording (who won, the "you won / computer won" form in computer games, completed or stopped) is reused as is.
- Rows are buttons with `aria-pressed` (or `aria-current`) for the selected one. Dates use `Intl.DateTimeFormat` with the current language, medium date and short time. The top line's parts (date, size, opponent) are separated by "·", and when it wraps no line starts or ends with one. Names go through the existing display-name helper and player-name component, so the computer is translated and gets its robot icon.
- New strings live under a `history.*` namespace in all six locales: the screen title (also the button's label), Back, empty state, Draw, Stopped, "vs Computer" with its difficulty, and the size format.

### Prototype

- The prototype on branch `prototype/game-history` (`/history-prototype?variant=A|B|C`, fixture results played by the real model) is the visual reference for rows and the board-plus-result detail. Its code is throwaway, written without tests or i18n: rewrite, don't copy. Delete the branch once this feature has shipped (`git push origin --delete prototype/game-history`, then the local branch).

## Testing Decisions

- Tests check external behavior through the highest existing seam: the whole app mounted with `mountGamePage` and driven through the page driver in `src/test/game-page.ts`, which stays the only place that knows the DOM. Extend the driver with History actions (open History, read the rows, choose a row, read the detail). Don't query the DOM in specs.
- A reload is a second `mountGamePage` on the same storage, as today. That covers HS-5 and HS-6 without new seams.
- Cases: completed and stopped games recorded (HS-1); a stopped empty game not recorded (HS-2); the 21st result dropping the oldest, newest first (HS-3, HS-11); Rematch producing a second result (HS-4); a restored finished game not re-recorded (HS-5); corrupt or missing storage giving an empty History with the game still playable (HS-6); row contents including the computer's translated name, Draw and Stopped (HS-12, HS-13); the newest selected on open and a click showing the chosen board read-only, with no Rematch/Settings (HS-15..HS-17); the history button on Welcome and Settings and not on the game screen; the game's name still present as accessible text on Settings (HS-23); Back returning (HS-9), plus Android back through the existing Capacitor `vi.mock` setup; labels in all six languages (HS-21).
- Computer games in specs fake only `setTimeout`/`clearTimeout`, as the existing computer-turn specs do.
- Not checkable in jsdom (no layout): the capped list height, the two layouts, the scroll to the board and Settings' header at 320 px (HS-14, HS-18, HS-19, HS-23). Check them by eye at 320 × 568, 360 × 640 and a desktop width, in both themes and in German (longest strings), as the prototype was. Also run `npm run check:step-following`, since Welcome's header changes.
- Prior art: the game-flow, privacy-screen and Android back-button specs.

## Out of Scope

- Replaying a game move by move. Lines are kept in draw order, so this stays possible later.
- Deleting one result or clearing the history.
- Saving games that are still being played, or resuming a game from History.
- Statistics (wins per player, streaks), filters or search.
- Syncing history between devices or exporting it.
- A history button on the game screen.

## Further Notes

- At the end of this scope, sync the design canvas (local boards in `docs/dots-and-boxes/design-canvas/` and the remote canvas) with the History screen and the new header button on Welcome and Settings. Then run `npm run store:screenshots`, since Welcome's and Settings' headers change in their shots and History gets its own shot after the result (seeded with five results, the second one chosen; LG-19), and review and commit the images.
- After it ships, delete the `prototype/game-history` branch (see Prototype above).

## Change: History as an accordion (2026-12-02)

**Status**: agreed in a grilling session on 2026-12-02. Not implemented. Stories **HS-24..HS-34** replace the shipped HS-14, HS-15, HS-18, HS-19 and HS-20 in [requirements](../dots-and-boxes/requirements.md#hs-game-history); HS-16 and HS-17 keep their wording with "chosen" read as "expanded". Fold them into requirements when the change ships. Terms: **Expanded** in [GLOSSARY.md](../../GLOSSARY.md).

### Problem Statement

History shows one board in a detail area that is apart from the list: above it on a phone, to its right on a wide screen. On a phone the player picks a row low in the list and the page jumps back up to a board far from the row they tapped; the list itself is boxed into 448 px and scrolls inside the page, so there are two scroll areas on one small screen. Which board belongs to which row is only told by a highlight.

### Solution

History becomes an accordion. Each result in the list is a header (today's row plus a chevron); below a header sits that result's content, the read-only board and result card exactly as the detail shows them today. One result at a time is **expanded**: the newest on arrival. Tapping another header collapses the expanded one, then expands the tapped one and scrolls its header to the top. Tapping the expanded header collapses it, leaving none expanded. The list is one column at every width, has no height cap, and scrolls with the page.

### User Stories

1. **HS-24**: As a player, I want each result in History to be a header that I tap to expand its final board and result card right below it, so that the board sits next to the result it belongs to.
2. **HS-25**: As a player, I want the newest result expanded every time History opens, so that I see a board straight away.
3. **HS-26**: As a player, I want only one result expanded at a time, so that the list stays short enough to scan.
4. **HS-27**: As a player, I want tapping another header to collapse the expanded result first and then expand the tapped one, so that I can follow what changed.
5. **HS-28**: As a player, I want tapping the expanded result's header to collapse it, leaving none expanded, so that I can fold the list away and scan all results.
6. **HS-29**: As a player whose device asks for reduced motion, I want results to collapse and expand instantly, so that nothing slides on screen.
7. **HS-30**: As a player, I want the tapped result's header scrolled to the top of the screen once it has expanded (smoothly unless the device asks for reduced motion), with focus left on the header, so that its board is in view even after the result above it collapsed.
8. **HS-31**: As a player, I want a chevron at the end of each header that points down when the result is collapsed and up when it is expanded, so that I know the header opens something.
9. **HS-32**: As a player on any screen size, I want History as one column in the centred column, with the list uncapped and scrolling with the page and the expanded content never scrolling on its own, so that there is one scroll area; on a wide screen the result card sits beside the board inside the content, as today.
10. **HS-33**: As a player using a keyboard or screen reader, I want each header to be a button that says whether its result is expanded and which content it controls, and the content to be a region named by its header, so that I can move through History without a mouse.
11. **HS-34**: As a player scrolling through History, I want its top section (the title, the line under it and Back) to stay at the top of the screen on an opaque background, with a tapped result's header scrolled to just below it, so that I can always leave History and the header I tapped is never hidden.
12. As a player who taps several headers quickly, I want the last tap to win, so that the result I tapped last is the one that ends up expanded (part of HS-27).
13. As a player who leaves History with everything collapsed, I want the newest result expanded again when I come back, since which result was expanded is not saved (part of HS-25).
14. As a player, I want the expanded header to keep the chosen style (accent border on the soft accent fill), so that the expanded result stands out in the list (part of HS-31).
15. As a player, I want History to stay in all six languages and both themes (HS-21, HS-22 unchanged), so that the change adds no untranslated text.

### Implementation Decisions

- **Page**: the History page drops its separate detail area and its two-column layout. The list holds one item per result: a header button (the existing row component plus a chevron) and, below it, the content. The content is the same locked game board and read-only result panel the detail shows today, laid out as today (result card under the board, beside it from 1024 px). Only the expanded result renders its content, so twenty boards are never mounted.
- **State**: the page holds the expanded result's id (newest on arrival, nothing saved) and, during a switch, the id waiting to expand. A tap while a switch runs replaces the waiting id (last tap wins); tapping the expanded header collapses it with nothing waiting.
- **Animation, no library**: collapse the expanded content's height to 0 (about 200 ms), then expand the tapped one from 0 to its measured height (about 200 ms), then let it size itself again. Each step ends on `transitionend`, with a timer of the same length as a fallback so a missed event never strands the list. `grid-template-rows` transitions are not used: the Android floor is Chrome 88 (AR-21), which can't animate them. Reduced motion: no transition, the switch is instant. Transforms only, no `scale`/`translate` utilities (AR-21); the chevron turns 180° with `transform`.
- **Scroll**: after the tapped result has expanded, its header is scrolled into view at the top of the screen's scroll area, smooth unless reduced motion. Collapsing (with nothing waiting) scrolls nothing. Focus stays on the header.
- **Sticky top section** (HS-34): the title, the line under it and Back are `sticky` at the top of the screen's scroll area, on the paper background and above the boards, so nothing shows through; that area stays the only scroll area. Right before a header is scrolled to, its scroll margin is set to the top section's height plus a little room, so it lands just below the section.
- **Layout**: one column at every width inside the existing centred column. The list loses its 448 px cap and its own scroll, so the screen's main area is the only scroll area. The board's "beside" widths shrink to the result card from 1024 px only (no list beside the board any more), and the centred column's width is recomputed from the largest board plus the result card. Inside the content the board is centred in the row at every width, and below 1024 px the result card under it spans the row's width.
- **Accessibility**: the header button has `aria-expanded` and `aria-controls` pointing at its content; the content is a `region` with `aria-labelledby` pointing at its header. `aria-pressed` goes. The expanded header keeps today's chosen style.
- **Icon**: a new inline icon component for Material Symbols Rounded "expand_more", like the other icons. Decorative (`aria-hidden`); the button's state is given by `aria-expanded`.
- **No new strings**: the header's accessible name is the row's text as today.

### Testing Decisions

- One seam, the existing one: the whole app through `mountGamePage`, driven by the page driver, which stays the only place that knows History's DOM. Its "choose a row" / "which row is chosen" helpers become "toggle a result" / "which result is expanded" (by `aria-expanded`), plus a reader for the expanded content (board and result card) and for the region's name.
- Specs run with reduced motion where they only check which result is expanded, so the switch is instant. The collapse-then-expand order and last-tap-wins run without reduced motion under faked `setTimeout`/`clearTimeout` (the timer fallback drives each step; jsdom fires no `transitionend`), checking after each step which result is expanded.
- The existing scroll watcher records scrolls of the expanded header instead of the detail: one scroll after a switch, its behavior smooth or auto by reduced motion; none after a collapse.
- Cases: newest expanded on arrival and again after leaving and coming back (HS-25); tapping another header collapses then expands (HS-26, HS-27); tapping the expanded header leaves none expanded (HS-28); reduced motion switches instantly (HS-29); the scroll after expanding (HS-30); `aria-expanded`, `aria-controls` and the region's name (HS-33); the expanded content still shows the locked board and read-only result card without Rematch or Settings (HS-16, HS-17).
- Not checkable in jsdom: the height animation itself, the chevron turn, the one-column layout and the absence of a nested scroll (HS-31, HS-32). Check by eye at 320 × 568, 360 × 640 and a desktop width, in both themes, in German, and on an Android build (Chrome 88 floor).
- Prior art: the existing History spec and its scroll watcher, the reduced-motion toggles in the page driver, the computer-turn specs' faked timers.

### Out of Scope

- Several results expanded at once, or remembering which result was expanded.
- Any change to what a header shows (HS-12, HS-13) or to the result card.
- Swipe gestures, keyboard arrow-key navigation between headers.

### Further Notes

- At the end, rewrite HS-14, HS-15, HS-18, HS-19 and HS-20 in requirements with HS-24..HS-34, update the History boards H1–H3 in `design.md` and the design canvas (local and remote), and regenerate the store images (History's shot: five results seeded; the expanded one replaces "the second one chosen", LG-19).
