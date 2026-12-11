# Turn rule setting: spec

Terms follow [GLOSSARY.md](../../GLOSSARY.md). User stories carry IDs **TU-n** for commits. Shipped rules this changes: TR-1 (turns), VC-11 and VC-17 (the computer player's turn and Normal strategy), RL-5 and WL-4..WL-9 (the turn step's caption), WL-11 and the remembered settings (ET-1..ET-13), in [requirements](../dots-and-boxes/requirements.md). Adds [ADR-0005](../adr/0005-turn-rule-is-a-setting.md), which amends [ADR-0004](../adr/0004-claiming-a-square-earns-another-turn.md).

**Status**: Shipped (#156, tasks #157–#160). Agreed in a grilling session on 2026-12-11. The rule changes are folded into [requirements](../dots-and-boxes/requirements.md) (GS-7, TR-1, TR-3, VC-11, VC-17, WL-4..WL-9, WL-11, RL-5), [ADR-0005](../adr/0005-turn-rule-is-a-setting.md) and the glossary (**Turn rule**, **Extra turn**, **One line each**), and the design canvas into [design](../dots-and-boxes/design.md#turn-rule-setting-2026-12-11-156); where they differ from this spec, they win.

## Problem Statement

The extra turn (ADR-0004, #147) made the game follow the classic rule: a player who closes a square draws again. Players like it, but against the computer on Normal it is often too hard to win: Normal takes every square on offer in a row, so one opened chain hands it the whole chain. Before #147 the turn always passed after every line (ADR-0002), which gave people more room. There is no way to choose between the two.

## Solution

- **Settings gets a Turn rule switch** with two options, in both game modes:
  - **Extra turn**: "Close a square and you move again." (today's rule, the default)
  - **One line each**: "Turns always alternate, even after closing a square." (the rule before #147)
- It is the first switch on Settings, above the game mode switch (so Difficulty stays right under the game mode switch in Versus computer), and looks and behaves like the Difficulty switch: a segmented control with one muted hint below it that describes only the selected option.
- The rule applies to everyone in the game, the computer player included. Settings remembers the last rule played, like the game mode and difficulty.
- Under **One line each** the turn passes after every line, claiming or not; the last square still ends the game. The game screen shows nothing new: its existing messages simply follow the rule, so there is no draw-again hint and no "moves again" message, and the turn line names the other player after every line.
- Under **One line each** the computer on Normal plays as it did before #147: claim when it can, else a safe line, else the line that gives the fewest squares away right now.
- The how-to-play step about turns says that, depending on the turn rule, closing a square may earn another line.

## User Stories

### The setting

1. **TU-1**: As a player, I want to choose the turn rule on Settings, so that I can play with or without the extra turn.
2. **TU-2**: As a player, I want the switch in both Two players and Versus computer mode, so that the rule isn't tied to the opponent.
3. **TU-3**: As a player, I want one hint under the switch that describes the selected option, in the same style as the difficulty hint, so that I know what each option means.
4. **TU-4**: As a player using a screen reader, I want the switch described by its hint, so that I hear what the selected option does (as VC-26).
5. **TU-5**: As a first-time player, I want Extra turn selected, so that the game plays by the classic rule unless I change it.
6. **TU-6**: As a returning player, I want the turn rule I played last kept across launches and within a session's draft, so that I don't switch it back every time (ET-1, WL-11).
7. **TU-7**: As a player whose saved settings have no or an unknown turn rule, I want Extra turn, so that Settings always opens (ET-11).
8. **TU-8**: As a player, I want the hint and option names in my language, so that the switch reads like the rest of Settings.

### The rule in the game

9. **TU-9**: As a player under One line each, I want the turn to pass to my opponent after every line, even one that closes a square, so that turns strictly alternate.
10. **TU-10**: As a player under One line each who closes the last square, I want the game to end at once, so that nothing changes at the end.
11. **TU-11**: As a player under Extra turn, I want the game to work exactly as today, so that nothing changes for the default.
12. **TU-12**: As a player under One line each, I want no draw-again hint and no "moves again" message, and the turn line to name whoever is on turn, so that the screen matches the rule.
13. **TU-13**: As a person playing the computer under One line each, I want the computer to draw one line per turn, so that it follows the same rule as me.
14. **TU-14**: As a person playing on Normal under One line each, I want the computer to claim when it can, else draw a safe line, else the line that gives me the fewest squares right now, so that it plays sensibly under strict alternation.
15. **TU-15**: As a player, I want Rematch to keep the turn rule, so that a rematch is the same game.
16. **TU-16**: As a player who reloads, I want a game in progress to continue under the rule it was started with, so that a reload never changes the rules mid-game.
17. **TU-17**: As a player who updates the app, I want a saved game and History results from before the update to read as Extra turn, so that they keep the rule they were played with.

### Teaching the rule

18. **TU-18**: As a new player, I want the turn step of the how-to-play demo to say that closing a square may earn another line depending on the turn rule, so that the text is true under both options.
19. **TU-19**: As the owner, I want the glossary, requirements and ADRs to describe the setting, so that nobody removes one of the rules by mistake.

### Design and store

20. **TU-20**: As the owner, I want the design canvas (local and remote) to show the Turn rule switch with its hint, so that the canvas matches the app.
21. **TU-21**: As the owner, I want the store images regenerated in all six languages, so that Settings and the caption are current.

## Implementation Decisions

### Texts (en / uk; the other four locales translated with them)

- Switch label: "Turn rule" / «Правило ходу».
- Extra turn: "Extra turn" / «Додатковий хід»; hint "Close a square and you move again." / «Закрили квадрат — ходите ще раз.»
- One line each: "One line each" / «По одній лінії»; hint "Turns always alternate, even after closing a square." / «Ходи завжди чергуються, навіть після закритого квадрата.»
- Demo turn step (RL-5, replaces "Close a square and you draw again. Otherwise the turn passes."): "Close a square and you may draw again, depending on the turn rule. Otherwise the turn passes." / «Закрили квадрат — залежно від правила ходу, можете ходити ще раз. Інакше хід переходить.» It must still fit the step-following check (SP-8..SP-10) in every language.

### Model

- The game gets a **turn rule** field, `'extraTurn' | 'oneLineEach'`. The constructor defaults a missing value to `'extraTurn'`, so saved games and History entries from before need no conversion (TU-17). It is set from Settings with the other settings (a setter or an extra argument next to `setGameMode`), and `start()` keeps it, so Rematch keeps it (TU-15).
- `drawLine`: when the game isn't finished, the turn passes if the line closed nothing **or** the rule is One line each. This is the pre-#147 behavior (commit `a2e3832^`) restored as an option. `isComputerTurn`, `legalMoves()` and the rest are unchanged.
- `GameSetupForm` gains the turn rule; `Page.vue`'s `gameSetup()` passes it on.

### Settings

- A third `BaseSegmentedControl` in `GameSetup.vue`, first, above the game mode switch, shown in both modes, with an options table `{ value, labelKey, hintKey }` and a computed hint for the selected option, as for difficulty (VC-26). Order: Extra turn, then One line each.
- The turn rule joins the setup draft (`useSetupDraft.ts`) and the last settings (`last-settings.ts`): saved by Play, read field by field with `oneOf`, falling back to `'extraTurn'` (TU-6, TU-7). No legacy key.
- New requirement in GS (next to the size hint) or VC-26's pattern, and WL-11 / the remembered-settings text mention the turn rule.

### Game screen

- No new UI. The draw-again hint (`Game.vue`, `claimedBy`) and the computer's "moves again" message (`GameStatus.vue`, `movesAgain`) already require the same player to still be on turn after a claiming line, so they disappear under One line each without changes. The computer's after-turn message ("Computer drew a line and claimed a square") stays. Tests confirm it (TU-12).
- The computer turn already draws whenever it's the computer's turn, so under One line each it draws one line and hands over (TU-13).

### Normal strategy

- `chooseComputerLine` reads the rule from the game. Under One line each, Normal's last step goes back to the pre-#147 scoring: among non-safe lines, the one whose squares get a third side the fewest (`givesAway`), not the shortest chain (`chainGivenAway`). The first two steps (claim the most, else a random safe line) are the same under both rules. Easy is unchanged.
- VC-17 and VC-11 are rewritten to cover both rules.

### Rules text and records

- `welcome.captions.turnPasses` rewritten in all six locales; the demo animation (Extra turn) is unchanged; the prerendered English Welcome follows; RL-5 and WL-4..WL-9 quote the new text.
- TR-1 becomes "under the Extra turn rule…", and a new TR-3 describes One line each (TR-2, the random first player, keeps its number); the switch is GS-7. ADR-0005 records the setting, ADR-0004 gets an "Amended by" note, and the glossary gains **Turn rule**, **Extra turn** and **One line each**, with **Turn** pointing to them. (ADR and glossary land with this spec.)

## Testing Decisions

- Test external behavior through the existing seams (spec "Testing Decisions" of earlier features); `src/test/game-page.ts` stays the only place that knows the DOM: add driver steps to pick and read the turn rule.
- **The whole app** (`mountGamePage`):
  - Settings shows the switch in both modes, Extra turn selected on a first launch, with the matching hint; switching changes the hint (TU-1..TU-5).
  - Play with One line each, relaunch: One line each is selected; Home and back keeps an unplayed change; garbage in the saved rule reads as Extra turn (TU-6, TU-7).
  - Two players, One line each: closing a square passes the turn and shows no draw-again hint; closing the last square ends the game (TU-9, TU-10, TU-12).
  - Versus computer, One line each, fake timers: a claiming computer line is followed by the person's turn, with no "moves again" message (TU-12, TU-13).
  - Rematch keeps the rule; a reload mid-game keeps it; an old saved game without the field plays as Extra turn (TU-15..TU-17).
- **The game model**: One line each passes the turn after one and after two claims; the last claim finishes the game; a missing field reads as Extra turn; existing TR-1 cases unchanged (TU-9..TU-11, TU-17).
- **The strategy** (fixed random source): under One line each, with no safe line, Normal picks the line giving the fewest squares a third side even when another line opens a shorter chain; under Extra turn it still picks the shortest chain (TU-14).
- **Not in `npm test`**: `npm run check:step-following` after the caption change; by eye at 320 × 568 in German that Settings fits; `npm run store:screenshots`.

## Out of Scope

- Showing the rule on the game screen, in History rows or in the result panel.
- A demo that plays under One line each, or a demo per rule.
- A Hard difficulty, or tuning Normal beyond restoring the pre-#147 scoring under One line each.
- Changing the default rule.

## Further Notes

- The user's motivation is difficulty against Normal; One line each is that lever, so Normal under One line each deliberately uses the weaker, pre-#147 last step.
- The setup form grows by one switch and hint; check that Play stays reachable at 320 × 568 (MB-11).
