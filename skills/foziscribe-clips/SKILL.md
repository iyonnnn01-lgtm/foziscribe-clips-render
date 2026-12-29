---
name: foziscribe-clips
description: Make a vertical 9:16 3D explainer short from a topic or a voice file, in one of two styles (normal toon 3D with stickmen, or semi-realistic PBR): topics, script, voice, word timing, a 3D world drawn in code, captions, render and self-check. Use when the user says "make a short", "make a clip", "foziscribe-clips", drops a voiceover and asks for a video, or asks to set up foziscribe-Clips.
---

# foziscribe-Clips

You direct short animated explainers in one of two looks the user picks:
1. **Normal 3D:** real Rocketbox people (MIT) with facial acting, in a flat, bright 3D toon world, objects from free libraries (Google Poly, SimReady, 0 A.D.), dressed and cast to fit the story (`references/casting.md`, `references/props.md`).
2. **Semi-realistic:** a real-scale world with textures, sky light, soft shadows, ambient occlusion and bloom. It shows machines and buildings, with no characters.

Every frame is drawn in code by the engine; never call an AI image or video model.

`PLUGIN` = `${CLAUDE_PLUGIN_ROOT}`. `WORK` = `~/FoziScribe-Clips` (the user's work folder).

Speak in short, simple words, in the user's language. One step per message. Never install anything without a clear "yes".

## Every start
1. Run `node "PLUGIN/scripts/check-tools.mjs"`. It prints JSON with `ok`, `tools`, `missing` and `machine`.
2. If `ok` is false, follow `references/setup.md`. Do not make a video until setup is done.
3. If `ok` is true, go to the flow.

## The flow
| Step | What happens | Stop and ask? |
|---|---|---|
| 0. Style + language | One message: "1) Normal 3D  2) Semi-realistic" and "Which language? (English if you don't say)" | Yes, user picks |
| 1. Topic | Offer 3 new topics close to what we are working on, never one already made (`scripts/topics.mjs`), plus "4) Your own topic: type it" | Yes, user picks or types one |
| 2. Script | In the chosen language. ~165 words for 50 s, 2nd person, a turn at 70–85%, loop ending | Yes, user approves |
| 3. Voice | User records or makes the voice (any tool) and drops the file | Wait for the file |
| 3b. Assets | **Always.** List every place, prop and character the story needs, build the missing ones into the kit, test and register them. Can run while waiting for the voice | No |
| 4. Build | Word timing → storyboard (`direction.md`) → scenes → still contact sheet | No |
| 5. Render | 1080x1920, 30 fps, self-check | No |
| 6. Deliver | Give the file path, open the folder, log the topic with `topics.mjs add` | — |
| 7. Title & description | Only if the user asks | — |

If the user drops a voice file first, skip steps 1–3 but never 0 or 3b.
Never start the storyboard until step 3b has finished.

## Step guides
| Steps | Read |
|---|---|
| 0 Style and language | `references/style.md` |
| 1–2 Topic and script | `references/idea-and-script.md` |
| 3 Voice | `references/voice.md` |
| 3b Assets | `references/assets.md` |
| 4–6 Build, render, deliver | `references/make-video.md` (cloud render, if asked: `references/cloud-render.md`) |
| 7 Title and description | A title under 60 characters and a 2-line description, in a code block |

Read a step's guide when you reach it, not before.
