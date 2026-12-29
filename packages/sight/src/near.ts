const FAR = 1e12;

/** Lower envelope of parabolas: squared distance to the nearest zero (Felzenszwalb, 2012). */
function spread(row: Float64Array, out: Float64Array, at: Int32Array, edge: Float64Array) {
  const n = row.length;
  const value = (i: number) => (row[i] as number) + i * i;
  let k = 0;
  at[0] = 0;
  edge[0] = -Infinity;
  for (let q = 1; q < n; q++) {
    let cross: number;
    do {
      const p = at[k] as number;
      cross = (value(q) - value(p)) / (2 * q - 2 * p);
    } while (cross <= (edge[k] as number) && k-- > 0);
    at[++k] = q;
    edge[k] = cross;
  }
  edge[k + 1] = Infinity;
  for (let q = 0, j = 0; q < n; q++) {
    while ((edge[j + 1] as number) < q) j++;
    const p = at[j] as number;
    out[q] = (q - p) ** 2 + (row[p] as number);
  }
}

/** Marks everything that is at most `reach` pixels away from a mark. */
export function near(marks: Uint8Array, width: number, height: number, reach: number): Uint8Array {
  const far = new Float64Array(width * height);
  // Along the rows, two passes are enough.
  for (let y = 0; y < height; y++)
    for (const [from, to, step] of [
      [0, width, 1],
      [width - 1, -1, -1],
    ] as const) {
      let distance = FAR;
      for (let x = from; x !== to; x += step) {
        const i = y * width + x;
        distance = marks[i] ? 0 : distance + 1;
        far[i] = step === 1 ? distance : Math.min(far[i] as number, distance);
      }
    }
  const out = new Uint8Array(width * height);
  const row = new Float64Array(height);
  const result = new Float64Array(height);
  const at = new Int32Array(height);
  const edge = new Float64Array(height + 1);
  for (let x = 0; x < width; x++) {
    for (let y = 0; y < height; y++) row[y] = Math.min(far[y * width + x] as number, FAR) ** 2;
    spread(row, result, at, edge);
    for (let y = 0; y < height; y++)
      out[y * width + x] = (result[y] as number) <= reach ** 2 ? 1 : 0;
  }
  return out;
}
