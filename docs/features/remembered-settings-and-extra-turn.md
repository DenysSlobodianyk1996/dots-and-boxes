# Remembered settings and the extra turn: spec

Terms follow [GLOSSARY.md](../../GLOSSARY.md). User stories carry IDs **ET-n** for commits. Shipped rules this changes: TR-1 (the turn always passes), VC-10, VC-11, VC-17, VC-21 (the computer player's turn), END-8 (the hint), WL-4..WL-9 and RL-5 (demo and rules text), WL-11 (the Settings draft) in [requirements](../dots-and-boxes/requirements.md). Supersedes [ADR-0002](../adr/0002-turn-always-passes.md) with [ADR-0004](../adr/0004-claiming-a-square-earns-another-turn.md).

**Status**: Shipped (#147, tasks #148–#153). Agreed in a grilling session on 2026-12-09, from three tester notes (Samsung Galaxy S24 Ultra), all in one scope. The rule changes are folded into [requirements](../dots-and-boxes/requirements.md) (TR-1, END-8, VC-10, VC-11, VC-14, VC-17, VC-21, WL-4..WL-9, WL-11, RL-5), [ADR-0004](../adr/0004-claiming-a-square-earns-another-turn.md) and the glossary (**Turn**, **Setup**), and the design canvas into [design](../dots-and-boxes/design.md#remembered-settings-and-the-extra-turn-2026-12-10-147); where they differ from this spec, they win.

## Problem Statement

Three tester notes, none of them a bug against today's spec, all of them friction:

- **Difficulty forgotten.** "After completely closing and reopening the app without playing a game, the difficulty had reverted to Normal … after a game, Easy had been retained." Settings only keeps the game mode and difficulty of the last game *started*; anything else lives in a draft that a new launch throws away.
- **Name forgotten.** "I entered 'David' in the Player 1 Name field … after completely closing and reopening the app … the Player 1 Name field was empty again." Names, colors and size are never kept across launches, so a returning player types their name before every first game of the day.
- **No extra turn.** "Whenever either player completed a box, the turn immediately passed to the other player. Under the traditional rules of Dots and Boxes, the player completing a box normally receives another turn." The app's strict alternation (ADR-0002) surprises people who know the game. The classic rule (Wikipedia; Berlekamp) is: completing a box scores it and the same player moves again; the turn passes after a line that completes no box.

## Solution

- **Settings remembers the last game.** Pressing **Play** saves the whole form: game mode, difficulty, both players' names and colors, and size. Every later launch opens Settings filled in with them. Within one session, the draft left by going Home still wins, as today. Changes made without pressing Play are not saved across a relaunch.
- **Claiming a square earns another turn.** A player who closes one or two squares draws again; the turn passes to the other player only after a line that closes nothing. The last square still ends the game. This applies in both game modes, to people and to the computer player.
- **Everyone can see why the same player is still on.** After a person claims, the hint box says to draw again. When the computer claims, the same hint box says it claimed and moves again, and it takes its usual pause before each of its lines.
- **The computer plays the new rule.** Normal takes every square on offer in a row, then draws a safe line, and when none is left opens the line that gives away the fewest squares. Easy is unchanged: a random legal line.
- **The rules teach the new rule.** The how-to-play demo (Welcome and the rules panel) shows an extra turn after a claim, and its caption says so, in all six languages. Store images are regenerated.

## User Stories

### Remembered settings

1. **ET-1**: As a returning player, I want Settings to open with the game mode I played last, even after the app was closed, so that I don't switch it back every time.
2. **ET-2**: As a returning player, I want the difficulty I played last to be selected after a relaunch, so that Easy stays Easy.
3. **ET-3**: As a returning player, I want my name already in the "You" / Player 1 field after a relaunch, so that I don't type it before every first game.
4. **ET-4**: As a returning player, I want my color kept, so that I keep playing as "my" color.
5. **ET-5**: As two people who share the device, I want both names and colors kept after a relaunch, so that a Two players rematch on another day is one tap on Play.
6. **ET-6**: As a returning player, I want the board size I played last kept, so that I don't reset it every time.
7. **ET-7**: As a player who switched from Two players to Versus computer, I want the second player's name and color I typed earlier still there when I switch back, so that nothing I typed is lost (CM-10).
8. **ET-8**: As a player, I want settings saved when I press Play, so that what's kept is what I actually played with.
9. **ET-9**: As a player who goes Home and back within one session, I want the unfinished changes I made on Settings still there, so that the draft keeps working as it does today (WL-11, WL-12).
10. **ET-10**: As a player who updates the app, I want the game mode and difficulty saved by the old version still used, so that the update doesn't forget them.
11. **ET-11**: As a player whose saved settings are damaged or from a future version, I want Settings to fall back to its defaults for anything it can't read, so that it always opens.
12. **ET-12**: As a first-time player, I want Settings to open with today's defaults (Versus computer, Normal, empty names, two different random colors, size 4), so that nothing changes for a new player.
13. **ET-13**: As a player, I want a saved name checked by the same rules as a typed one when I press Play (required, unique, not the computer's name), so that a remembered name can't start an invalid game.

### The extra turn

14. **ET-14**: As a player who closes a square, I want to draw another line, so that the game follows the classic rule.
15. **ET-15**: As a player who closes two squares with one line, I want to own both and draw again once, so that a double claim works like a single one.
16. **ET-16**: As a player, I want the turn to pass to my opponent after a line that closes nothing, so that the game still alternates.
17. **ET-17**: As a player who claims several squares in a row, I want to keep drawing while each line claims, so that I can take a whole chain.
18. **ET-18**: As a player who closes the last square, I want the game to end at once, so that nobody is asked to draw on a full board.
19. **ET-19**: As a player on an extra turn, I want my next line to follow the usual rules (it starts from a drawn line), so that the extra turn isn't a special case.
20. **ET-20**: As a person who just claimed a square, I want the hint to say "You claimed a square — draw again" (Versus computer) or "Bodhi claimed a square — draw again" (Two players), so that I know the turn didn't get stuck.
21. **ET-21**: As a person on an extra turn, I want the draw-again hint to stay until I draw my next line, so that I can't miss it.
22. **ET-22**: As a person, I want the hint box sized for the longest hint including the draw-again one, so that Stop doesn't move when it appears (END-8).
23. **ET-23**: As a player using a screen reader, I want the draw-again hint announced politely, so that I hear why it's still my turn.
24. **ET-24**: As a player whose saved game was in progress when the app updated, I want that game to continue under the new rule from its next line, so that the update doesn't break it.
25. **ET-25**: As a player, I want History's saved results unchanged by the new rule, so that old games still show as they ended.
26. **ET-26**: As a player, I want Stop, Rematch and the score to work unchanged during an extra turn, so that nothing else feels different.

### The computer player's extra turns

27. **ET-27**: As a person playing the computer, I want the computer to get an extra turn when it claims a square, so that it plays by the same rules as me (VC-11).
28. **ET-28**: As a person playing the computer, I want a pause of about one second before each of the computer's lines, so that I can follow a run of claims.
29. **ET-29**: As a person playing the computer, I want the hint box to say "Computer claimed a square and moves again" ("…two squares and moves again") after each claiming line, so that I know why it's still the computer's turn.
30. **ET-30**: As a person playing the computer, I want the board locked and "Thinking…" shown for the whole run, so that I can't draw during the computer's turn.
31. **ET-31**: As a person playing the computer, I want every line the computer drew in its last turn highlighted when my turn comes, so that I can see the whole run, not just its last line.
32. **ET-32**: As a person playing the computer, I want the usual "Computer drew a line" message after its turn ends, so that the end of its run is clear.
33. **ET-33**: As a person, I want Stop, the rules panel and leaving the game to pause or cancel the computer in the middle of a run as they do today, so that a run never moves behind a dialog (VC-13, RL-6).
34. **ET-34**: As a person who reloads during the computer's run, I want it to continue after the usual pause, so that a reload doesn't skip its extra turn (VC-21).
35. **ET-35**: As a person playing on Normal, I want the computer to take every square on offer, two-square lines first, so that it plays sensibly under the new rule.
36. **ET-36**: As a person playing on Normal, I want the computer to draw a safe line when it has nothing to claim, so that it doesn't hand me squares.
37. **ET-37**: As a person playing on Normal, I want the computer, when no safe line is left, to open the line that lets me claim the fewest squares in a row, so that it limits the chain it gives away.
38. **ET-38**: As a person playing on Easy, I want the computer still to draw a random legal line, extra turns included, so that Easy stays easy.

### Teaching the rule

39. **ET-39**: As a new player watching the demo on Welcome or in the rules panel, I want to see a player claim a square and then draw again, so that I learn the extra turn before I play.
40. **ET-40**: As a new player, I want the step that explains turns to read, in my language, that closing a square earns another line and otherwise the turn passes, so that the text matches the game (RL-5).
41. **ET-41**: As a search engine or a visitor with scripts off, I want the prerendered English Welcome to show the same steps, so that the static page and the app agree (SV-2).
42. **ET-42**: As a reader of the docs, I want the glossary, requirements and ADRs to describe the new rule, so that nobody "fixes" it back.

### Design and store

43. **ET-43**: As the owner, I want the design canvas (local and remote) to show the draw-again hint, the computer's "moves again" message and the new demo step, so that the canvas matches the app.
44. **ET-44**: As the owner, I want the store images regenerated in all six languages, so that the screenshots show the new caption and hints.

## Implementation Decisions

### Remembered settings (ET-1..ET-13)

- One new storage key holds the **last settings**: `{ gameMode, difficulty, values: { player1, player2, size } }`, the same shape the in-memory setup draft already uses. It is written by Settings when a valid form is submitted with Play, from the form as it stands (the second player's fields too, even in Versus computer mode, CM-10). Nothing else writes it; Rematch and History don't touch it.
- Settings fills itself from, in order: the in-memory draft (this session's Home/Back, unchanged) → the last settings → the legacy `GAME_MODE`/`DIFFICULTY` keys (for mode and difficulty only) → today's defaults. Each field is read on its own: an unknown game mode or difficulty, a size outside 2..10, a non-string name or a color that isn't a hex falls back to that field's default (two different random swatches when a color is missing). Saved games may hold any hex, so a saved color isn't required to be a swatch.
- The legacy keys stay readable; Play stops writing them once the new key exists (or keeps writing them, whichever keeps the storage keys spec simpler). Storage failures are ignored on read and write, as for `WELCOME_SEEN`.
- A saved name is not re-validated on open; Play runs the usual rules (required, unique case-insensitively, not the computer's name).
- WL-11 is rewritten: the draft is still in memory only, but a new launch now opens with the last settings instead of empty fields. The glossary's **Setup** entry changes with it.

### The extra turn in the model (ET-14..ET-19, ET-24..ET-26)

- Drawing a line keeps the current player when the line closed one or two squares and the game isn't finished; otherwise the turn passes to the opponent. This is the whole rule change in the game model; `isComputerTurn`, `legalMoves()` and the saved game shape are unchanged. Valid starts (ADR-0003) apply on an extra turn as on any turn.
- Saved games need no conversion: the saved current player is valid under both rules. History results are final boards and don't change.
- TR-1 is rewritten; ADR-0004 supersedes ADR-0002; the glossary's **Turn** becomes "a player's run of lines: it continues after a line that claims a square and passes after one that claims none".

### The person's draw-again hint (ET-20..ET-23)

- The game screen knows the last line and how many squares it closed. When it's a person's turn and the line just drawn was theirs and claimed, the hint box shows the draw-again hint instead of the usual next-step hint, until they draw their next line. Versus computer: "You claimed a square — draw again." Two players: "{name} claimed a square — draw again." (name through the display-name helper). It keeps the hint box's standout style and its polite live region.
- Both texts join the hint set whose longest member fixes the hint box's height in each language (END-8, UP-4).
- New messages in all six locales.

### The computer player's run (ET-27..ET-34)

- The computer turn already waits and draws whenever it's the computer's turn; after a claiming line it's still the computer's turn, so it schedules the next line after the usual pause (`COMPUTER_DELAY_MS`). The board stays locked throughout. Stop, the rules panel, Rematch, Settings and leaving the game pause or cancel the pending line as today.
- The line under the turn: "Thinking…" (pulsing) before each of its lines. After each claiming line that isn't the last square, the hint box (otherwise hidden on the computer's turn) shows "Computer claimed a square and moves again" / "Computer claimed two squares and moves again" for the pause, in its standout style and announced politely, so every repeat turn is explained in the same place as the person's draw-again hint; both texts count toward the hint box's height (END-8). After the run, the line under the turn shows today's "Computer drew a line" / "…and claimed a square" ("…two squares"), until the person draws.
- Every line the computer drew in its last turn keeps the "newest computer line" highlight until the person draws. After a reload during the person's turn only the lines the saved game can identify are highlighted (at least the newest, as VC-21 does today). *(Decided while writing the spec, not in the grilling: flag it if you disagree.)*

### Normal strategy (ET-35..ET-38)

- The strategy stays a pure function of the game, the difficulty and a random source; it chooses one line per call and is called once per line of a run.
- Normal, in order: a line that claims the most squares (two before one); otherwise a random safe line; otherwise the line after which the opponent can claim the fewest squares in a row (their whole chain under the new rule, counted by playing their claims greedily), ties broken at random. No double-dealing, no Hard level.
- Easy unchanged. VC-17 is rewritten (its note that the person claims at most one square goes away).

### Demo and rules text (ET-39..ET-42)

- The demo script is re-scripted: still a watch-only, looping 2 × 2 game of 12 legal lines on a real game, now with at least one claim followed by the same player's next line. The winner and score may change; the board must end full with the winner marked.
- The `turnPasses` caption is rewritten in all six languages (for example, en: "Close a square and you draw again. Otherwise the turn passes."), and its step plays the extra turn. The other captions stay unless the new script needs it. The prerendered Welcome stays in step.
- RL-5 and WL-4..WL-9 are rewritten. Run `npm run check:step-following`.

### Design and store (ET-43, ET-44)

- Last step (docs/README workflow step 5): local `design-canvas/*.dc.html` boards and `design.md` (draw-again hint, "moves again" message, demo step), then the remote canvas republished to the same URL, then `npm run store:screenshots`, reviewed and committed.

## Testing Decisions

- Test external behavior only, through the existing seams; no new seam.
- **The whole app** (`mountGamePage` with the `GamePage` driver in `src/test/game-page.ts`, which stays the only place that knows the DOM; a relaunch is a second mount on the same storage):
  - Play a game, relaunch, open Settings: mode, difficulty, names, colors and size are the ones played (ET-1..ET-6). Change them without Play, relaunch: the last played values are back (ET-8). Home and back within a session keeps unfinished changes (ET-9). Old `GAME_MODE`/`DIFFICULTY` only: those are selected, names empty (ET-10). Garbage in the new key: defaults (ET-11). First launch: defaults (ET-12). A remembered name that clashes with the other player's is still rejected on Play (ET-13).
  - Two players: closing a square keeps the same player on turn and shows the draw-again hint with their name; a line closing nothing passes the turn and drops the hint (ET-14, ET-16, ET-20, ET-21). Closing the last square ends the game (ET-18).
  - Versus computer with fake timers: a computer line that claims is followed, after one pause, by another computer line; the message reads "…moves again" between them; the board stays locked; after its run the person sees "Your turn" and the run's lines highlighted (ET-27..ET-32). Stop mid-run cancels the pending line (ET-33). A reload mid-run resumes after the pause (ET-34).
  - A saved game from before the update continues (ET-24).
  - Welcome demo: a claim is followed by a line of the same color; the turn caption shows the new text (ET-39, ET-40).
  - Driver additions: read the hint text (if not there), read the computer's message line (exists), read highlighted computer lines, fill/read Settings fields on a relaunch.
- **The game model** (`dots-and-boxes-game.spec.ts`): rewrite the TR-1 cases: one claim and two claims keep the turn; no claim passes it; the last claim finishes the game (ET-14..ET-18).
- **The strategy** (`computer-strategy.spec.ts`, fixed random source): Normal takes a two-square line over a one-square line, takes a claim over a safe line, picks a safe line when nothing is claimable, and when no safe line exists picks the line giving away the shortest chain; Easy is any legal line (ET-35..ET-38).
- **Not in `npm test`**: `npm run check:step-following` after the demo change; by eye at 320 × 568 in German that the draw-again hint fits and Stop doesn't move; `npm run store:screenshots`.
- Prior art: `computer-game.spec.ts`, `game-screen.spec.ts`, `returning-players.spec.ts` (relaunch), `GameSetup.spec.ts`, `welcome.spec.ts`, `computer-strategy.spec.ts`.

## Out of Scope

- Saving settings on every change (only Play saves; the tester's "changed it, closed the app" case still reverts).
- A Hard difficulty, double-dealing or any chain-sacrifice strategy; any change to Easy.
- A setting to choose between the classic and the strict-alternation rule.
- Converting saved games or History results.
- A button to clear remembered settings.
- Replying to the tester.

## Further Notes

- The extra-turn rule is the classic one: Wikipedia ("a player who completes the fourth side of a 1×1 box earns one point and takes another turn") and Berlekamp's move/turn distinction, as summarised in arXiv 1811.10747.
- The settings work (ET-1..ET-13) is independent of the rule change and can ship first; everything on the rule hangs off the model change.
