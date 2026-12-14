# Walk, jog, sprint, idle and a sip from motion capture

`bake.mjs` turns recordings of real people into `src/characters/walkClips.json`, which
`src/characters/MocapPose.js` plays on every character. `bake_actions.mjs` does the same for things
done with the upper body while the legs carry on (`src/characters/actionClips.json`; so far a sip
of a drink, played by `src/characters/Drink.js`). The recordings themselves aren't in the repo (only
re-baking needs them).

```
node tools/assets/mocap/bake.mjs <folder with the source files>
node tools/assets/mocap/bake_actions.mjs <folder with the source files>
```

| Clip | Source | Files |
| --- | --- | --- |
| Walk | [CMU Graphics Lab Motion Capture Database](http://mocap.cs.cmu.edu/), subject 07 | `07.asf`, `07_01.amc`, `07_02.amc`, `07_06.amc`, `07_09.amc` |
| Jog | The same, subject 35 | `35.asf`, `35_17.amc` to `35_26.amc` |
| Sprint | The same, subject 127 | `127.asf`, `127_06.amc`, `127_07.amc`, `127_08.amc` |
| Idle | [100STYLE](https://zenodo.org/record/8127870), Neutral | `Neutral_ID.bvh` |
| Sip | CMU, subject 13, trial 09 ("drink soda"): the first of its two sips | `13.asf`, `13_09.amc` |

Licences:

- **CMU** is free for all uses, and may be included in products, but not resold as motion data. They
  ask for this credit: the data used in this project was obtained from mocap.cs.cmu.edu, and the
  database was created with funding from NSF EIA-0196217.
- **100STYLE** is [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): Ian Mason, Sebastian
  Starke and Taku Komura, *Real-Time Style Modelling of Human Locomotion via Feature-Wise
  Transformations and Local Motion Phases* (2022). We use nine seconds of it, resampled and looped.
