# Claiming a square earns another turn

Supersedes [ADR-0002](0002-turn-always-passes.md).

**Amended** by [ADR-0005](0005-turn-rule-is-a-setting.md) (2026-12-11): this rule is now the default **Extra turn** option of the turn rule setting; **One line each** brings back strict alternation.

A player who closes one or two squares draws again; the turn passes to the other player only after a line that closes nothing, and the last square ends the game. This is the classic dots-and-boxes rule. Testers expected it and read strict alternation as a bug, so the product owner switched to it (2026-12-09, [spec](../features/remembered-settings-and-extra-turn.md)).

## Consequences

- Chains of claims in one turn now exist. The computer player's Normal strategy claims greedily, then plays a safe line, then opens the smallest chain; it does not use the expert "double-dealing" sacrifice.
- The computer player can take several lines in one turn, each after its usual pause.
- The how-to-play demo and its captions teach the extra turn.
- Saved games and History results need no conversion: the saved current player is valid under both rules.
