#!/usr/bin/env bash
# Runs a command up to 3 times, for downloads that fail now and then when many runners start at once.
# Usage: bash tools/retry.sh "<label>" <command> [args...]
set -o pipefail
label="$1"; shift
log="$(mktemp)"
for attempt in 1 2 3; do
  if "$@" 2>&1 | tee "$log"; then exit 0; fi
  if [ "$attempt" -lt 3 ]; then
    wait_s=$(( attempt * ${RETRY_DELAY:-15} + RANDOM % 10 ))
    echo "::warning title=$label::Attempt $attempt failed, trying again in ${wait_s} s"
    sleep "$wait_s"
  fi
done
# Show the end of the log as an annotation, so the cause is visible without opening the raw log.
echo "::error title=$label failed 3 times::$(tail -c 1500 "$log" | tr '\n' '|' | tr -d '\r')"
exit 1
