import assert from "node:assert/strict";
import { fitToMatrix, planChunks, rangesFor } from "./chunk-math.mjs";

const covers = (p) => {
  const r = rangesFor(p);
  assert.equal(r[0].start, 0);
  assert.equal(r.at(-1).end, p.frames - 1);
  r.forEach((x, i) => { assert.ok(x.end >= x.start); if (i) assert.equal(x.start, r[i - 1].end + 1); });
};

for (const [frames, max, min] of [[1500, 20, 60], [1500, 20, 100], [59, 20, 60], [1, 20, 60], [1799, 7, 60], [100, 60, 1], [301, 20, 60]]) {
  const { size, chunks } = planChunks(frames, max, min);
  assert.ok(chunks >= 1 && chunks <= max, `chunks ${chunks} for ${frames}`);
  covers({ frames, size, chunks });
}
assert.deepEqual(planChunks(1500, 20, 60), { size: 75, chunks: 20 });
assert.deepEqual(planChunks(59, 20, 60), { size: 59, chunks: 1 });

// Matrix limit: 10 videos x 60 chunks = 600 must shrink to <= 256 and still cover every frame.
const plans = Array.from({ length: 10 }, () => ({ frames: 3000, ...planChunks(3000, 60, 1) }));
fitToMatrix(plans);
assert.ok(plans.reduce((a, p) => a + p.chunks, 0) <= 256);
plans.forEach(covers);
assert.throws(() => planChunks(0, 20, 60));
console.log("chunk-math: all tests passed");
