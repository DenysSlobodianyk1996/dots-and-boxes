# The turn rule is a setting

Amends [ADR-0004](0004-claiming-a-square-earns-another-turn.md).

Players choose the **turn rule** on Settings, for both game modes: **Extra turn** (closing a square earns another line; ADR-0004, the default) or **One line each** (the turn passes after every line, as under ADR-0002). The extra turn made Normal too hard to beat for some players, and strict alternation is the lever that gives them back room (2026-12-11, [spec](../features/turn-rule-setting.md)).

## Consequences

- Both rules are supported for good: don't remove either, or collapse them into one, without a new decision.
- The rule is part of the game and is saved with it. A game or History result without one reads as Extra turn.
- The computer player follows the chosen rule. Under One line each, Normal's last resort is the line that gives away the fewest squares right now, not the shortest chain.
- The demo plays Extra turn; its turn caption says the extra line depends on the turn rule.
