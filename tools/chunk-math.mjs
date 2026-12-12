// How a video's frames are cut into chunks (one chunk = one runner). Pure functions, tested in CI.

export const MATRIX_LIMIT = 256; // GitHub's hard limit for jobs in one matrix

/** Aim for maxChunks pieces, but never pieces shorter than minFrames. Returns { size, chunks }. */
export function planChunks(frames, maxChunks, minFrames) {
  if (!Number.isInteger(frames) || frames < 1) throw new Error(`bad frame count: ${frames}`);
  let n = Math.min(maxChunks, Math.max(1, Math.ceil(frames / minFrames)));
  const size = Math.ceil(frames / n);
  n = Math.ceil(frames / size); // no empty last chunk
  return { size, chunks: n };
}

/** Shrinks the biggest plans, in place, until all chunks together fit in one matrix. */
export function fitToMatrix(plans, limit = MATRIX_LIMIT) {
  if (plans.length > limit) throw new Error(`Too many videos (${plans.length}); at most ${limit} per run.`);
  while (plans.reduce((a, p) => a + p.chunks, 0) > limit) {
    const big = plans.reduce((a, b) => (b.chunks > a.chunks ? b : a));
    big.chunks -= 1;
    big.size = Math.ceil(big.frames / big.chunks);
    big.chunks = Math.ceil(big.frames / big.size);
  }
  return plans;
}

/** The inclusive frame ranges of one plan: [{ idx, start, end }]. They cover 0..frames-1 exactly once. */
export function rangesFor({ frames, size, chunks }) {
  return Array.from({ length: chunks }, (_, idx) => ({ idx, start: idx * size, end: Math.min(frames, idx * size + size) - 1 }));
}
