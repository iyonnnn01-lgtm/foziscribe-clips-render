#!/usr/bin/env bash
# Tries the Hugging Face asset scripts for real (run by .github/workflows/asset-test.yml).
# Writes results/assets.txt and results/props.png.
set -u
cd "$(dirname "$0")/.."
mkdir -p results
log="$PWD/results/assets.txt"
: > "$log"
cd engine
got=()
for pair in "poly:barrel" "simready:chair" "0ad:house"; do
  set_name="${pair%%:*}"; word="${pair#*:}"
  echo "=== $set_name: find '$word'" >> "$log"
  out=$(node scripts/find-asset.mjs "$word" --set "$set_name" --max 3 2>&1); echo "$out" >> "$log"
  echo "--- first record of the list" >> "$log"
  head -n 1 ".cache/assets/$set_name.jsonl" 2>/dev/null | cut -c1-1500 >> "$log"
  id=$(echo "$out" | grep -m1 "^$set_name:" | cut -f1)
  [ -z "$id" ] && continue
  echo "--- fetch $id" >> "$log"
  if node scripts/fetch-prop.mjs "$id" "test_$set_name" >> "$log" 2>&1; then
    got+=("\"props/test_$set_name.glb\"")
    ls -l "public/props/test_$set_name.glb" | awk '{print "bytes", $5}' >> "$log"
  fi
done
# what the light (mobile) tier of SimReady is made of, and what each saved file uses
id=$(node scripts/find-asset.mjs chair --set simready --max 1 | grep -m1 "^simready:" | cut -f1)
node scripts/fetch-prop.mjs "$id" test_mobile --tier mobile >> "$log" 2>&1
for f in public/props/test_*.glb; do node -e 'const d=require("fs").readFileSync(process.argv[1]);const g=JSON.parse(d.slice(20,20+d.readUInt32LE(12)));console.log("extensions",process.argv[1],JSON.stringify(g.extensionsUsed||[]),"bytes",d.length)' "$f" >> "$log" 2>&1; done
node scripts/credits.mjs >> "$log" 2>&1
if [ ${#got[@]} -gt 0 ]; then
  joined=$(IFS=,; echo "${got[*]}")
  npx remotion still PropTest ../results/props.png --props="{\"srcs\":[$joined]}" --scale=0.6 --gl=swangle --timeout=240000 >> "$log" 2>&1 || echo "RENDER FAILED" >> "$log"
fi
