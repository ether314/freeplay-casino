// Uniform random integers from the browser's CSPRNG (rejection sampling, no modulo bias).
export function randInt(n) {
  if (!(n > 0)) throw new Error('randInt needs n > 0');
  const range = 0x100000000;
  const limit = range - (range % n);
  const buf = new Uint32Array(1);
  let x;
  do {
    crypto.getRandomValues(buf);
    x = buf[0];
  } while (x >= limit);
  return x % n;
}

export function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
