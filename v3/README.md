# v3: the workout guide in 3D

`../v3.html` is the page. The days, sets and cues are in its `DAYS` list, as in v2.

| File | What it is |
| --- | --- |
| `figures.js` | the 3D code, built from `src`. Do not edit it by hand |
| `figures2d.js` | the drawn figures of v2. They stand in for moves without a 3D figure, and for browsers without WebGL |
| `src/player` | the web player of [TalktoFit 3D Exercises](https://github.com/cihataykas/talktofit-3d-exercises), commit `f28f0b3`. The only change: helper functions at the end of `index.ts` are exported |
| `src/figures.ts` | draws all cards with one WebGL renderer, so that the page stays light on a phone |
| `data` | only the clips, body and equipment that the page uses, from the same project |

## Changes to the data

- `clips/dumbbell-romanian-deadlift-male.bin` is their Kettlebell Romanian Deadlift, holding dumbbells. The movement is the same.
- `skins/male.jpg` is scaled down to 1024 x 1024.
- `catalog.json` lists the muscles and mistakes of the clips used here. For a stretch, `hold` is the frame of the position to hold.

## Add a move

1. Find it in their `data/catalog.json`, and copy `data/clips/<id>-male.bin` here.
2. The start of that file names its rig and equipment (`prop`, `stationary`, `pieces`, `rigid`). Copy any that are missing.
3. Add its muscles and mistakes to `data/catalog.json`, and its id to `CLIPS` in `v3.html`.

## Build `figures.js`

Only needed after a change in `src`:

```
npm install --no-save three@0.188.0 esbuild
npx esbuild v3/src/figures.ts --bundle --minify --format=esm --target=es2022 --outfile=v3/figures.js
```

## Licenses

All MIT. Keep these files with the page: `LICENSE-talktofit-3d-exercises.txt`, `LICENSE-three.txt`, and `data/equipment/gym3d-LICENSE.txt` for the gym machines.
