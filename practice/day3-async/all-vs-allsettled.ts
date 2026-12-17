// Promise.all vs allSettled vs race vs any, with fake tasks so the timing is predictable.
//   npx tsx practice/day3-async/all-vs-allsettled.ts
const task = (name: string, ms: number, fail = false) =>
  new Promise<string>((resolve, reject) =>
    setTimeout(() => (fail ? reject(new Error(`${name} failed`)) : resolve(name)), ms),
  );

const t0 = performance.now();
const elapsed = () => `${Math.round(performance.now() - t0)} ms`;

// all: everything must succeed; rejects as soon as one fails (B at 200 ms)
try {
  await Promise.all([task('A', 100), task('B', 200, true), task('C', 300)]);
} catch (e) {
  console.log(`all        -> rejected "${(e as Error).message}" after ${elapsed()}`);
}

// allSettled: waits for every task, gives each result or error
const settled = await Promise.allSettled([task('A', 100), task('B', 200, true), task('C', 300)]);
console.log(
  'allSettled ->',
  settled.map((r) => (r.status === 'fulfilled' ? `ok ${r.value}` : `error ${(r.reason as Error).message}`)),
);

// race: the first one to finish wins, success or failure (useful for timeouts)
const timeout = new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timeout')), 150));
try {
  console.log('race       ->', await Promise.race([task('slow', 500), timeout]));
} catch (e) {
  console.log(`race       -> ${(e as Error).message}`);
}

// any: the first SUCCESS wins, fails only if all fail
console.log('any        ->', await Promise.any([task('X', 300, true), task('Y', 200), task('Z', 400)]));

// When to use which:
// all        - I need every result (user + their settings) and one failure means the whole thing failed
// allSettled - independent things, show what worked (my CLI: one bad package must not hide the others)
// race       - a timeout, or "whichever answers first"
// any        - several mirrors of the same data, take the first that works
