# Direct it like a film

Read this before the storyboard. A short looks good when each shot tells the viewer where to look, who is
speaking and how they feel, and when the picture keeps changing.

## The first 2 seconds
- Start on the strangest picture of the story, already in motion. No title card, no empty room.
- The first spoken words and the first action land together.

## Every shot
- One idea, one subject, one action. If you cannot say it in a sentence, split it.
- 1.5 to 2.5 s. Vary the size: wide to show where, medium to show who, close to show a feeling. Never the
  same size three shots in a row.
- Eye line: two people talking face each other (`facing` about ±0.55) and look at each other
  (`gaze={[other.x, 0, other.z]}`). Keep each on the same side of the frame across the cuts.
- The speaker gets `speech={speechOf(WORDS, first, last)}`: the mouth follows the letters, in time.
  The listener reacts: a face change and a small gesture on the word that hits them.
- Cut to the reaction on the big word, not after it.

## Acting
- A new pose or face about every 2 s. Make the pose match the words (point on "there", shrug on "maybe").
- Strong feeling = big body: a shocked hop, an angry stamp. Use `energy` 0.6 for a serious story, 1.4 for comedy.
- A character who is only standing is a mistake. Walk in, sit down, pick something up, turn away.

## Camera and light
- Camera at the eyes of the people for a conversation, low for power, high for weakness.
- Slow push-in on a moment that matters, a hard cut for a surprise. Use the angle presets of `Camera.tsx`.
- The light comes from the `<Place>`: pick a place whose mood fits the line.

## Sound and text
- A sound on every cut that matters (hit, whoosh, pop), music under the voice, quieter on the key line.
- Captions big and in the safe band; one word highlighted at a time. A number on screen the moment it is spoken.

## End
- The last shot answers the first, so the short loops.

## Check before the render
1. `node scripts/preview.mjs Short-<slug> --every 30` and look at the sheet: is anyone out of frame, floating,
   inside a prop, or the same size three times in a row? Is any shot empty?
2. `npm run sheet` for the close checks in `make-video.md`.
3. Count: at least 5 shot sizes, a face change every ~2 s, someone moving in most shots.
