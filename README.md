# Sproutwood Garden

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/ilenium889/sproutwood-garden/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/ilenium889/sproutwood-garden/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

A tiny gardening game for the make.fun best gardening game bounty. Plant seeds, water the beds, shoo aphids, and harvest before the season ends.

## How to play

- **Plant:** pick a seed packet in the shop (click `+` to buy more), then click an empty bed. Seven crops pay off on different schedules — radishes in 2 days, pumpkins in 6.
- **Water:** pick the watering can and click a bed. Wet soil grows crops overnight; rain does it for free.
- **Harvest:** click a glowing ripe crop to sell it. Each season has a star crop that sells for double (lettuce in Spring, tomato in Summer, pumpkin in Autumn).
- **Pests:** aphids sometimes settle on a bed and stop that crop growing — click them to shoo them away.
- **Days and seasons:** press Space or End Day to sleep. Crops grow, soil dries, and a new day begins. A season is 10 days; beds, soil and standing crops carry over.
- **Extras:** sunflowers help their neighbours grow through bees; strawberries fruit twice.

## Controls

Mouse to play. `1` / `2` / `3` switch tools, `Space` ends the day, `P` pauses, `M` mutes, `R` restarts.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

The game is plain static files under `game/` — no build step, no network requests, no assets. All art is drawn in code and all sounds are synthesised.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
