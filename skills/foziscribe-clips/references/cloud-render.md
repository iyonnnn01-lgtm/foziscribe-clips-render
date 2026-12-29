# Step 5 (optional): Render on GitHub Actions

Use only when the user asks for it and has a clone of their `foziscribe-clips-render` repository.
`REPO` = that clone. Ask where it is; never guess.

## Before pushing
Check the visibility with `gh repo view --json visibility` in `REPO`. Say what will be uploaded (engine source
and the voice file). In a public repository anyone can read them. Wait for a clear "yes".

## Render
```
cd "REPO" && node tools/send-short.mjs <slug>
gh run watch
gh run download --name <slug>.mp4 --dir "WORK/videos"
```
The push to `render/<slug>` starts the Render workflow. Then continue with step 6.

## When it fails
- Open the failed job's error annotation first; it shows the end of the log.
- A download failure: `gh run rerun <run-id> --failed` renders only the failed chunks and then merges.
  Chunk files are kept for 1 day, so rerun within that time.
- The same step failing twice: stop and show the user the error.

Never ask the user to paste a token in the chat. Use the `git` / `gh` login already on their computer.
