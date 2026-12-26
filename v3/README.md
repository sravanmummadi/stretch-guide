# v3: the workout guide in 3D

Two pages use this folder: `../v3.html`, the gym guide, with the male body, and `../home.html`, the home workout, with the female body. The days, sets and cues are in the `DAYS` list of each page.

| File | What it is |
| --- | --- |
| `figures.js` | the 3D code, built from `src`. Do not edit it by hand |
| `cards.js`, `cards.css` | the cards with a figure, turning it, and the big view |
| `figures2d.js` | the drawn figures of v2, for `v3.html`. They stand in for moves without a 3D figure, and for browsers without WebGL. `home.html` has its own |
| `src/player` | the web player of [TalktoFit 3D Exercises](https://github.com/cihataykas/talktofit-3d-exercises), commit `f28f0b3`. The only change: helper functions at the end of `index.ts` are exported |
| `src/figures.ts` | draws all cards with one WebGL renderer, so that the page stays light on a phone |
| `src/moves.py` | the moves made for this guide, as key poses for the generator of that project |
| `data` | only the clips, body and equipment that the page uses, from the same project |

## Changes to the data

- `clips/dumbbell-romanian-deadlift-*.bin` is made with their generator (`motions/`): their Romanian deadlift, holding dumbbells.
- 17 more clips are not in their project. They are made for this guide with the same generator, from `src/moves.py`: band pull-apart, doorway chest opener and stretch, cross-body shoulder, overhead triceps, child's pose, child's pose with a side reach, thread the needle, lat stretch, hip circles, standing quad, seated hamstring, calf and figure-4 stretches, march in place, one-arm row on a chair, and glute bridge with a dumbbell.
- `skins/*.jpg` are scaled down to 1024 x 1024.
- `catalog.json` lists the muscles and mistakes of the clips used here. For a stretch, `hold` is the frame of the position to hold.

## Add a move

1. Find it in their `data/catalog.json`, and copy `data/clips/<id>-male.bin` (gym) or `-female.bin` (home) here.
2. The start of that file names its rig and equipment (`prop`, `stationary`, `pieces`, `rigid`). Copy any that are missing.
3. Add its muscles and mistakes to `data/catalog.json`, and its id to `CLIPS` in the page.

## Build `figures.js`

Only needed after a change in `src`:

```
npm install --no-save three@0.188.0 esbuild
npx esbuild v3/src/figures.ts --bundle --minify --format=esm --target=es2022 --outfile=v3/figures.js
```

## Licenses

All MIT. Keep these files with the page: `LICENSE-talktofit-3d-exercises.txt`, `LICENSE-three.txt`, and `data/equipment/gym3d-LICENSE.txt` for the gym machines.
