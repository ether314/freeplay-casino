// Bucket Pick: a ball falls through four rows of pegs and bounces left or right at each, 2^4 = 16 equally likely paths (bit i of the path number is the bounce at row i, 1 for right). It lands in one of five buckets, numbered
// by the number of right bounces: bucket 0 (1 path), 1 (4), 2 (6), 3 (4) or 4 (1). The player chooses a bucket before the ball drops. A bucket with n paths wins in n of 16, so it pays 15.36 / n (15.36x, 3.84x, 2.56x, 3.84x,
// 15.36x), an exact hundredth for every bucket, and every bucket returns exactly 96.0000%. Pays are multiples of the stake (stake back inside), exact over the 16 paths for each bucket (tools/simulate-bucketpick.mjs).
// Pure functions only.
export const ROWS = 4;
export const PATHS = 16;
export const BUCKETS = 5;
/** Paths into each bucket: 1, 4, 6, 4, 1 (the binomial row), counted in tools/simulate-bucketpick.mjs. */
export const COUNTS = [1, 4, 6, 4, 1];
/** Pay for a win by bucket. 96.0000%: n / 16 x 15.36 / n = 0.96. */
export const PAYS = [15.36, 3.84, 2.56, 3.84, 15.36];
/** Boost, 102.0000%: 16.32 / n = 16.32, 4.08, 2.72, 4.08, 16.32. */
export const BOOST_PAYS = [16.32, 4.08, 2.72, 4.08, 16.32];
/** The bounces of a path number, row by row: 0 left, 1 right. */
export const bouncesOf = (path) => Array.from({ length: ROWS }, (_, i) => (path >> i) & 1);
/** The bucket a path lands in: the number of right bounces. */
export const bucketOf = (path) => bouncesOf(path).reduce((a, b) => a + b, 0);
/** Units returned for a stake, the path the ball takes and the bucket chosen. */
export const returnFor = (stake, path, bucket, pays = PAYS) => (bucketOf(path) === bucket ? Math.round(stake * pays[bucket]) : 0);
