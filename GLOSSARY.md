# Dots and Boxes

A turn-based game on a square grid of dots: players draw lines between neighboring dots and claim the squares they close. Played by two people on one device, or by one person against the computer.

## Board

**Size**:
The number of squares per side, written N. The board is N×N squares and (N+1)×(N+1) dots.
_Avoid_: field size, grid size

**Dot**:
A grid point at a row and column, from 0 to N inclusive.
_Avoid_: point, node

**Line**:
A drawn edge between two orthogonally neighboring dots, belonging to the player who drew it.
_Avoid_: edge, stick, segment

**Square**:
A cell of the board bounded by four possible lines.
_Avoid_: cell, box

**Owned square**:
A square whose four lines are all drawn; it belongs to the player who drew the fourth line, for good.
_Avoid_: dirty square, closed square, captured square

## Moves

**Dot1**:
The first dot a player picks for a move, where the new line starts.
_Avoid_: start point, source

**Dot2**:
The second dot a player picks, a free neighbor of Dot1, where the new line ends.
_Avoid_: end point, target

**Valid start**:
A dot that can be Dot1 right now: any dot on an empty board, otherwise an end of an existing line that still has a free neighbor.

**Legal move**:
A line the current player may draw right now: from a valid start to one of its free neighbors.
_Avoid_: valid move, possible line

**Safe line**:
A line that doesn't give any square its third drawn side, so the opponent can't claim a square with their next line.

## Players and turns

**Player**:
A participant in a game, identified by a name that is unique within the game.
_Avoid_: user, gamer

**Computer player**:
A player whose moves the game makes automatically, shown as "Computer" in the current language.
_Avoid_: AI, bot, PC, robot

**Current player**:
The player whose turn it is.

**Turn**:
One player's run of lines. Under **Extra turn** it continues after a line that claims a square and passes to the other player after a line that claims none (ADR-0004); under **One line each** it is a single line (ADR-0005).
_Avoid_: round

**Turn rule**:
Whether claiming a square earns another line, chosen on Settings for both game modes and saved with the game: **Extra turn** (closing a square earns another line; the default) or **One line each** (the turn passes after every line) (ADR-0005).
_Avoid_: turn mode, bonus move, classic/strict

**Score**:
The number of owned squares a player has.

## Game

**Game mode**:
Who the opponent is: **Two players** (two people on one device) or **Versus computer**.
_Avoid_: game type, variant

**Difficulty**:
How well the computer player plays: **Easy** or **Normal**. Only applies in Versus computer mode.
_Avoid_: level, strength

**Stop**:
Ending a game early, on request; the current scores decide the result.
_Avoid_: quit, abort, surrender

**Draw**:
A finished game where both players have the same score.
_Avoid_: tie

**Rematch**:
A new game with the same players, size, game mode and difficulty, on an empty board.

**Setup**:
Choosing the game mode, turn rule, difficulty, players and size before a game starts. Its screen is titled "Settings" / «Налаштування». It opens with the settings of the last game started (game mode, turn rule, difficulty, names, colors, size), kept across launches.
_Avoid_: config

**Settings** (result panel button):
Leaving a finished game for setup, where everything can be chosen again. Labelled "Settings" / «Налаштування» (NG-10).
_Avoid_: new game, New game settings, change settings, config

**Result card**:
The hero card at the top of the result panel when a game ends: trophy (or robot), the winner or "Draw", the score as `5 : 3` and the reason (completed or stopped).
_Avoid_: game over screen, result screen, popup

**Result** (in History):
A game that ended (completed or stopped, with at least one line), saved on the device with the time it ended: its players and colors, size, game mode, difficulty and final board. The app keeps the last 20.
_Avoid_: record, log entry, match

**History**:
The screen listing the saved results, newest first. One result at a time can be expanded to show its final board (read-only) and result card; the newest is expanded on arrival. Opened from the history button in the header on Welcome and Settings.
_Avoid_: archive, past games, statistics

**Expanded** (result in History):
The one result whose final board and result card are showing. Expanding another collapses it first; collapsing it leaves none expanded.
_Avoid_: chosen, selected, open

## App

**App name**:
"Dots and Boxes" (uk «Крапки й квадрати»), the classic game's name; this app adds the house rule that every line after the first starts from an existing one (see Valid start). A product name only: inside the game the term stays Square.
_Avoid_: Dots & Lines, Точки й лінії, box (for a square)

**Swatch**:
One of the 8 fixed, named player colors (coral, teal, sunflower, sky, lavender, leaf, berry, tangerine). A person picks one on the setup screen; the computer player gets the one that looks most different from the person's.
_Avoid_: color picker, palette color

**Rules panel**:
The panel with the "How to play" rules, opened from the info button in the header and closed with ✕, a tap outside or Esc.
_Avoid_: rules drawer, rules modal, rules toggle

**Welcome**:
The screen that opens on launch until Start has been pressed once (later launches skip it for Setup, still reachable through Home and Back), and never when a saved game is restored: the How-to-play demo, its caption and Start, which leads to Setup.
_Avoid_: onboarding, intro, landing page

**How-to-play demo**:
The short, watch-only game that loops on Welcome, drawn live by the app. It isn't a video or GIF, and nobody can tap it.
_Avoid_: tutorial, video, GIF

**Home button**:
The round header button on Setup that goes back to Welcome.

**Back button**:
The secondary button beside Play on Setup that goes back to Welcome, the same as the Home button.

**Start** (Welcome button):
The button on Welcome that leads to Setup. It doesn't start a game.

**Play** (Setup button):
The button on Setup that starts the game with the chosen settings.
_Avoid_: Save

**Language menu**:
The list of the six languages (EN, УК, DE, FR, IT, ES) that the header's language button opens.
_Avoid_: language toggle, language switcher

**Theme**:
The light or dark version of the app's Warm cream look; follows the device until the player switches it with the theme button in the header.
_Avoid_: mode (that word belongs to game mode), skin
