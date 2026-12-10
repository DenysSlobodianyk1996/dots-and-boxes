export const CURRENT_GAME = 'CURRENT_GAME'
export const LOCALE = 'LOCALE'
// the last game mode and difficulty a game was started with, as older versions saved them; now
// only read when LAST_SETTINGS is missing (CM-3, CM-7, CM-29, ET-10)
export const GAME_MODE = 'GAME_MODE'
export const DIFFICULTY = 'DIFFICULTY'
// the theme picked with the header button; missing → follow the device setting (VR-14, VR-15)
export const THEME = 'THEME'
// the last 20 results, newest first; only the game history module reads and writes it (HS-1..HS-7)
export const GAME_HISTORY = 'GAME_HISTORY'
// true once Start was pressed on Welcome; a launch at / then opens Settings (RP-1, WL-1, WL-11)
export const WELCOME_SEEN = 'WELCOME_SEEN'
// the Settings form as Play last started a game with it: { gameMode, difficulty, values }
// (WL-11; ET-1..ET-13)
export const LAST_SETTINGS = 'LAST_SETTINGS'
