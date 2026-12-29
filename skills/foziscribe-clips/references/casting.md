# Cast the people for the story

Every person is a **Rocketbox avatar** (Microsoft, MIT licence): a real 3D character with its own clothes,
2048-pixel textures, a skeleton and a face that can show 52 expressions. They stand in the toon world, lit by the lights of each `<Place>`.

## 1. Pick who is in the story

Before the storyboard write one line each for **era**, **place** and **who appears**. Then choose a name
from `src/kit/rig/cast.ts` (the clothes come from the avatar, so pick the one that wears what the story needs):

| Story | Names |
|---|---|
| Everyday | `adult` `man` `woman` `girl` `kid` `grandma` `grandpa` `teenBoy` `bigGuy` |
| Work | `worker` `engineer` `architect` `businessman` `businesswoman` `boss` `doctor` `nurse` `surgeon` `scientist` `police` `policewoman` `guard` `firefighter` `firefighterF` `pilot` `pilotF` `soldier` `soldierF` `chef` `delivery` `farmer` `woodcutter` `athlete` `athleteF` `referee` `tourist` |
| Indonesia | `ibuHijab` `bapakBakso` `siswaSD` `siswiSD` |
| Tales and history | `king` `queen` `wizard` `senator` `legionary` `sultan` |

- Everyone in one story belongs to the same era and place. Do not put a firefighter in a Roman street.
- The avatars are modern people. For another era, pick the closest avatar and add costume pieces:
  `wear={{ hat: "crown", robe: "#7a2a8c", cape: "#a8323c", sash: "#6b2f8c" }}`.
  Hats: `hijab peci crown straw wizard helmet turban cap beanie tophat chef`. Colours: `hatColor`, `trim`.
- A different avatar for one character: `who={{ avatar: "Medical_Male_03", hat: "cap" }}`. All 115 ids are in
  `src/kit/data/avatars.json` (Business, Chef, Construction, Delivery, Fire, Gardener, Medical, Military,
  Pilot, Police, Security, Sports, Wood, 43 adults, children).
- Download what the story uses before rendering: `node scripts/fetch-avatar.mjs --cast`
  (or `node scripts/fetch-avatar.mjs Medical_Female_01 ...`). Each avatar is about 3.5 MB. When a short is sent
  to the cloud render, only the avatars it uses travel with it.
- Keep the same avatar and clothes for a character in every shot.
- Look at a still of each new person before building the shots.

## 2. Make them act

- The expression moves the whole body: happy bounces, shocked hops and flails, angry stamps, scared
  shivers, sad slumps, crying covers the eyes. Change `faces` on the words that carry a feeling.
  The face itself uses ARKit shapes (`rig/expressions.ts`).
- Gestures that keep moving: `wave`, `celebrate`, `jump`, `clap`, `explain`, `point`, `shrug`, `bow`.
- `talk={[[start, end]]}` (frames) while the character speaks: mouth shapes, head and hands follow.
- `energy`: 0.6 for a serious story, 1 normal, 1.4 for comedy.
- A new pose or face about every 2 seconds; do not leave a character idle through a whole line.
- `facing` is a real turn: 0 = to the camera, ±0.55 for two people talking, ±1.57 = profile.
- `bones` on `<Character>` shows the skeleton when a pose looks wrong (remove before the render).
