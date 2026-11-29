# Sporebound

[![make.fun · make-minecraft-01](https://make.fun/badge/make-minecraft-01.svg)](https://make.fun/bounty/make-minecraft-01?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)
[![rank](https://make.fun/badge/make-minecraft-01/Davton90/sporebound/rank.svg)](https://make.fun/bounty/make-minecraft-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)
[![reward](https://make.fun/badge/make-minecraft-01/Davton90/sporebound/reward.svg)](https://make.fun/bounty/make-minecraft-01?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)

An original voxel sandbox for make.fun's **Make Minecraft (with a twist!)**
bounty. You are a lantern-keeper in a vertical cave, and the only way out is
up: **seeds you plant grow into solid mushroom blocks**, so a good build is
one you cultivate.

## Play

```sh
node serve.ts
# open http://localhost:8080
```

- **A/D** move, **W/Space** jump
- **E** plant a spore on moss or dirt (grows in 8 s)
- **Left click** mine, **right click** place, **1/2/3** select a block
- **R** restart

Collect five glowcaps and light the shrine at the top before the dark tide
rises.

## Run the entry

```sh
node main.ts
MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to `/output` and writes
`dossier.json` with the kit's `buildDossier`.

## Licence

MIT — see [LICENSE](LICENSE). The game, art and sounds are my own work.