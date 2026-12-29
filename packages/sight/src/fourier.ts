/** Two pictures at once: one in the real part, one in the imaginary part. */
export interface Pair {
  re: Float32Array;
  im: Float32Array;
}

/** One row or column, in place. Its length must be a power of two. */
function transform(re: Float32Array, im: Float32Array, cos: Float32Array, sin: Float32Array) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j] as number, re[i] as number];
      [im[i], im[j]] = [im[j] as number, im[i] as number];
    }
  }
  for (let size = 2; size <= n; size *= 2) {
    const half = size / 2;
    const step = n / size;
    for (let start = 0; start < n; start += size)
      for (let k = 0, t = 0; k < half; k++, t += step) {
        const a = start + k;
        const b = a + half;
        const c = cos[t] as number;
        const s = sin[t] as number;
        const br = re[b] as number;
        const bi = im[b] as number;
        const x = br * c - bi * s;
        const y = br * s + bi * c;
        re[b] = (re[a] as number) - x;
        im[b] = (im[a] as number) - y;
        re[a] = (re[a] as number) + x;
        im[a] = (im[a] as number) + y;
      }
  }
}

function waves(n: number, sign: number) {
  const cos = new Float32Array(n / 2);
  const sin = new Float32Array(n / 2);
  for (let i = 0; i < n / 2; i++) {
    cos[i] = Math.cos((2 * Math.PI * i) / n);
    sin[i] = sign * Math.sin((2 * Math.PI * i) / n);
  }
  return [cos, sin] as const;
}

/** A Fourier transform of a pair of pictures, in place. Both sides must be powers of two. */
export function fourier({ re, im }: Pair, width: number, height: number, back = false) {
  const sign = back ? 1 : -1;
  const [cosX, sinX] = waves(width, sign);
  for (let y = 0; y < height; y++) {
    const from = y * width;
    transform(re.subarray(from, from + width), im.subarray(from, from + width), cosX, sinX);
  }
  const [cosY, sinY] = waves(height, sign);
  const r = new Float32Array(height);
  const i = new Float32Array(height);
  for (let x = 0; x < width; x++) {
    for (let y = 0; y < height; y++) {
      r[y] = re[y * width + x] as number;
      i[y] = im[y * width + x] as number;
    }
    transform(r, i, cosY, sinY);
    for (let y = 0; y < height; y++) {
      re[y * width + x] = r[y] as number;
      im[y * width + x] = i[y] as number;
    }
  }
  if (!back) return;
  const all = width * height;
  for (let k = 0; k < all; k++) {
    re[k] = (re[k] as number) / all;
    im[k] = (im[k] as number) / all;
  }
}
