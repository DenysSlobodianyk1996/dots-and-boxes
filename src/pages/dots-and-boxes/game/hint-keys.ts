// Every hint the game screen can show under the turn and score: Game picks one, and GameStatus
// reserves the height of the tallest (draw-again for each person included) so the area never
// jumps (UP-5, END-8)
export const HINT_KEYS = {
  firstLine: 'game.hintFirstLine',
  start: 'game.hintStart',
  selected: 'game.hintSelected',
  // after a person's claim (TR-1, END-8); drawAgain takes {name} in Two players
  drawAgainYou: 'game.hintDrawAgainYou',
  drawAgain: 'game.hintDrawAgain',
} as const
