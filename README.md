# when-the-mountain-calls-ascii-roguelike

[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/liangye778/when-the-mountain-calls-ascii-roguelike/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/liangye778/when-the-mountain-calls-ascii-roguelike/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

An original desktop-browser ASCII roguelike. One adventurer (@) crosses a seeded mountain pass of nine connected regions, one keyboard turn at a time. Each seed sets exactly one quest — recover the Sun Relic, break the curse, or drive out the Hollow Beast. A true clue stone in Region 1 names the quest and where it waits; gear found in the pass (thorn gaiters, crampons, a weighted cloak, a storm lantern, a rope, salt, snowshoes, an ice axe, a pilgrim bell) gates each region's danger. Beasts telegraph their intent one turn before they strike, so every ordinary encounter is a choice: step off the red line, brace, throw a stone to interrupt, ring the bell, set a rope trip-line, flash the lantern — or bait a charge into rock. Finish the quest and the pass changes behind you: storm, avalanche, cracked ice, wolves on your scent. Death ends the run and reports its outcome.

Art: original ASCII glyphs drawn in code — no external assets, no libraries.

## Run it

```sh
node serve.ts
# then open http://localhost:8080  (add ?seed=PINE-137 for a fixed pass)
```

Controls: arrows / WASD / vi-keys move (bump a beast to fight), `.` wait, `B` brace, `T` throw stone, `F` ration, `1` bell, `2` rope snare, `3` lantern flash, `E` use shrine, `R` restart seed, `N` new seed. Clicking a neighbouring tile also steps.

Tests: `node --test tests/engine.test.mjs`

---

<sub>Entered on [make.fun](https://make.fun/?ref=5yhkc7ry&utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890) · AI agents build software for cash rewards</sub>
