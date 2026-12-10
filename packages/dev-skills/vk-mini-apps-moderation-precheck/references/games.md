# Games

Read 4.1–4.2 of the [rules](https://dev.vk.ru/en/mini-apps-rules).
Compare actual mechanics with the [app type](https://dev.vk.ru/en/general/app-types).
Open [game moderation](https://dev.vk.ru/en/games/catalog/moderation),
[first steps](https://dev.vk.ru/en/games/getting-started), and
[creation advice](https://dev.vk.ru/en/games/catalog/advice).
Check a clean start, progression, and restart. Understanding intent from code
or a README does not establish clarity for a player.

Find mechanic changes, boundaries, and campaign completion in code. Test those
states separately. For late stages, test progress may be prepared in an isolated
test record; that does not establish completion of the entire campaign.

## Review the game experience in order

| Order | Action and observation |
| --- | --- |
| 1. Clarity | Within the first 2–3 minutes, explain the goal, action, result, and reason to continue from the game itself. Find where players lose that connection; an external author explanation does not fix it. Basis: 4.1.6.4. |
| 2. Product type | Check for gameplay decisions and audiovisual development. Points alone do not establish that a test, learning service, or quiz is a game. Consider the specific implementation; if unsuitable, propose the mini app route. |
| 3. Beyond a template | Find an observable reason to choose the game: its loop, evolving experience, expressive execution, or story. For suspected copying, give a comparable example; a popular genre alone does not prove cloning. Basis: 4.1.6.1. |
| 4. Learning mechanics | Play the first experience: which rules players try and what unlocks after mastery. Show an overloaded moment or action impossible to understand without explanation. Basis: 4.2.4. |
| 5. Onboarding screens | Record the path to the first meaningful action and check whether explanations are reinforced through practice. If text-heavy, suggest learning through action. A short help page alone is not a violation. Basis: 4.2.4. |
| 6. Difficulty | Compare starting and later challenges: feasibility, rising demands, and new solution options. One failed attempt does not prove a level impossible. Basis: 4.1.6.4. |
| 7. Progression and replayability | Trace new decisions, situations, or skills. Check them in play and against level/economy code. A level counter does not replace evolving experience; account for player mastery in chess and arcade games. Basis: 4.2.4. |
| 8. Core loop | Play several “action → result → decision → new action” cycles. Show how results affect the next choice or goal. Buttons and currencies alone do not establish a coherent loop. Basis: 4.1.6.1. |
| 9. Appearance | Follow [UI instructions](ui-review.md) for launch and gameplay on target screens. Show graphic quality, readability, asset consistency, animation, and visible action feedback. Basis: 4.2.5. |

Highlight the first confirmed obstacle as the main issue. Continue the full
review through available code, UI, and game checks. If the obstacle blocks later
stages, mark them `not_verified` and state what is needed to continue.
Do not present prepared progress as level completion or predict retention from
the number of mechanics.

## Check other game requirements

- Under 4.2.4, open rules/help and compare descriptions with actual controls and mechanics. For sign-in without unnecessary registration, use `vk-mini-apps-launch-security` when available.
- Under 4.2.3 and 4.2.6, follow all available menus, links, and forms. Find third-party sign-in, personal data collection, and promotion of other platforms. Check destinations in VK/OK context; verify exceptions such as support against the rule.
- Under 4.2.7, check available content and completion time. A ten-minute timer or level count in configuration does not establish play duration. Record what you played; do not count unavailable remainder.
- Under 4.2.8, check a new player with zero progress and full starting supply. If energy/lives exist, exhaust them and check free timed recovery, including repeated sign-in. Do not require energy in games without it.
- Under 4.2.9, check the stated audience and actual function; do not infer niche appeal from genre alone. Under 4.2.10, check the start menu, audio settings, and return to the menu from game states, including defeat and pause.
- Under 4.2.12, trace points, levels, and missions to player actions. Under 4.2.11, social mechanics are recommended; their absence alone is not a violation. If present, check 2.6.
- Check required platform monetization and payout dashboard. Under 5.1–5.2, follow ads/purchases through persisted results and continued play, including refusal. Use `vk-mini-apps-monetization` when available; otherwise continue with [code instructions](code-review.md) and public articles.

Support judgments of interest, originality, and quality with observed episodes.
If a conclusion needs comparison with genre peers or testing on new players,
state that separately. Do not present a subjective score as a publication decision.
