export const bucketOf = r => (r <= 5 ? 0 : r <= 10 ? 1 : 2);
export const BUCKETS = ["0-5", "6-10", "11+"];
export const points = (pick, runs) => [10, 3, 0][Math.abs(BUCKETS.indexOf(pick) - bucketOf(runs))];
export const overs = n => `${Math.floor(n / 6)}.${n % 6}`;
