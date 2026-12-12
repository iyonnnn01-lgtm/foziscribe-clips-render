# foziscribe-clips-render

Cloud helper for the **foziscribe-Clips** Claude Code plugin. It renders a short on GitHub Actions
by cutting the video into frame ranges and rendering all of them **at the same time** on separate
runners, then joining the pieces. Word timing (Whisper) and contact sheets run here too.

*Bahasa Indonesia: [README.id.md](README.id.md)*

```
 push render/<slug>  ──►  plan ──┬─►  chunk 000 ─┐
 (or Run workflow)               ├─►  chunk 001 ─┤
                                 ├─►  …  (up to 20 at once)
                                 └─►  chunk 019 ─┴─►  merge ──►  <slug>.mp4
                                                     (concat, frame + audio check, −14 LUFS)
```

`engine/` is the same engine the plugin installs into `~/FoziScribe-Clips/.engine` (Remotion + three.js).

## Workflows

| Workflow | What it does | Start it |
|---|---|---|
| **Render** | Plan, render chunks in parallel (frames and audio of each range), merge, check, master to −14 LUFS | push a branch `render/<slug>`, or Actions → Render → Run workflow |
| **Transcribe voice** | Whisper word timings for `engine/public/<slug>/voice.*` — useful when the model download is blocked on your own network | Actions → Transcribe voice |
| **Contact sheets** | The self-check stills, spread over parallel runners, one sheet image each | Actions → Contact sheets |
| **Check** | Typecheck and script checks | automatic on push / PR |

### Render a short from the plugin's work folder

```bash
git clone https://github.com/<you>/foziscribe-clips-render && cd foziscribe-clips-render
node tools/send-short.mjs <slug>          # copies your short + voice, pushes render/<slug>
gh run watch                              # follow it
gh run download --name <slug>.mp4         # the finished video
```

`send-short.mjs` looks in `~/FoziScribe-Clips/.engine` (use `--engine <dir>` for another place). It copies
`src/` (so kit pieces built in the asset step come along), the short's voice and the sound effects,
then pushes with your own git login. No token is read or stored by this repo.

### Run by hand

Actions → **Render** → *Run workflow*. Give one or more slugs (`water-tower canal-lock`).
Each video is planned and rendered on its own set of runners.

| Input | Default | Meaning |
|---|---|---|
| `chunks` | 20 | Most chunks (parallel runners) per video |
| `min_frames` | 60 | No chunk shorter than this, so short videos are not over-split |
| `crf` | 23 | Quality; same as the local render |
| `tabs` | 2 | Browser tabs per runner (runners have 4 CPUs) |
| `gl` | swangle | OpenGL backend; software GL for runners without a GPU. Try `angle` if you see GL errors |
| `timeout_s` | 180 | Seconds one frame may take to get ready; 3D scenes on software GL are slow |
| `master` | on | Loudness-master to −14 LUFS with `engine/scripts/master.mjs` |
| `release` | off | Also publish a GitHub Release. **Public** in a public repo |
| `retention_days` | 7 | How long the finished video stays downloadable |

## How parallel is it?

* Standard GitHub-hosted runners are free and unlimited in public repositories.
* A free account runs **20 jobs at once** (Pro 40, Team 60). The workflows set `max-parallel: 20`; raise it in
  `.github/workflows/render.yml` if your plan allows more. Extra chunks simply queue.
* One matrix can hold 256 jobs; the planner shrinks big plans to fit.
* A 50 s short (1500 frames) becomes 20 chunks of 75 frames. Each chunk renders the sound of its own frames
  too (lossless), so no single runner has to walk through the whole video. The merge encodes the audio to AAC once.
* The merge job joins the chunks **without re-encoding** the video and fails if the frame count is wrong,
  so a missing chunk can never give a short video.

## Good to know

* **Public repo = public files.** Everything you push, including voice files, can be read by anyone. Use a private
  repo for anything you do not want to share (then your plan's free minutes apply instead of unlimited).
* The sample shorts in `engine/` ship with their voice files; only `water-tower`, `canal-lock`, `windmill` and
  `arch-bridge` are registered in `engine/src/Root.tsx`.
* Finished videos are workflow artifacts (`<slug>.mp4`), kept for `retention_days`. Chunks are deleted after a day.
* Remotion has its own license terms for companies: <https://www.remotion.dev/license>.
