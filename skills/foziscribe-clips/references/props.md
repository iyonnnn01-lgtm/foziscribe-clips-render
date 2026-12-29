# Objects and set pieces from the asset libraries

Props and scenery come from free 3D libraries, not from shapes drawn by hand. For a thing the kit already
has (`Place`, `Block`, ...) use the kit. For anything else, find a model:

| Library | `--set` | Good for | Size | Licence |
|---|---|---|---|---|
| Google Poly | `poly` | everyday objects, animals, trees, buildings, cars (9,971) | **not real**: give `height` | CC-BY 3.0: credit the author |
| NVIDIA SimReady | `simready` | indoor, industrial, medical, office props (2,595) | real metres | CC-BY 4.0: credit |
| 0 A.D. art | `0ad` | ancient buildings, soldiers, animals, plants (1,670) | game units: give `height` | CC-BY-SA 3.0: credit and share-alike, read it before publishing |
| Retro3D collection | (itch.io links) | PS1 / pixel props, CC0 | download by hand | CC0 |

```
node scripts/find-asset.mjs "wooden barrel" --set simready      list matches (downloads the list once)
node scripts/fetch-prop.mjs simready:<id> barrel                 saves public/props/barrel.glb + the credit
node scripts/fetch-prop.mjs --url https://.../x.glb crate        any other .glb link (Retro3D, Poly Haven ...)
```
```tsx
<Prop src="props/barrel.glb" height={0.9} position={[1.2, 0, 0.5]} rotation={[0, 0.6, 0]} />
```
- `height` is the real height in metres (table 0.75, door 2.1, barrel 0.9). Props are scaled with the
  people (`WORLD`), so real sizes look right next to them.
- Hybrid look: `filter="smooth"` (default) for main objects, `filter="pixel"` for retro props with hard texels.
  `look="toon"` turns a model into flat cartoon colour, `look="keep"` (default) keeps its textures.
- `clip="idle"` plays an animation of the model (0 A.D. units have idle, walk, run ...).
- Heavy models (over 60,000 triangles, common in SimReady) are simplified automatically after the download.
  Do not use `--tier mobile`: its textures are KTX2, which this engine cannot read. Keep a shot to about 15 props.
- Credits: `node scripts/credits.mjs` prints the lines to put in the video description. CC-BY is only
  allowed with the author named. Never use a model of a real person, a brand or a copyrighted character.
- If Hugging Face cannot be reached: `HF_ENDPOINT=https://hf-mirror.com node scripts/find-asset.mjs ...`.
- Check a still of each prop in the set (size, floor contact, not floating) before building the shots.
