// Day 5: does O(n²) vs O(n) actually matter? Time both duplicate finders.
//   npx tsx practice/day5-dsa/timing.ts
import { findDuplicates } from './problems.js';
import { binarySearch } from './structures.js';

// O(n²): indexOf walks the array again for every item
const slowDuplicates = (items: readonly number[]) =>
  [...new Set(items.filter((n, i) => items.indexOf(n) !== i))];

function time(label: string, fn: () => unknown): void {
  const start = performance.now();
  fn();
  console.log(`  ${label.padEnd(28)} ${(performance.now() - start).toFixed(1).padStart(8)} ms`);
}

for (const n of [1_000, 10_000, 50_000]) {
  // random numbers between 0 and n, so there are plenty of repeats
  const data = Array.from({ length: n }, () => Math.floor(Math.random() * n));
  console.log(`n = ${n.toLocaleString('en-US')}`);
  time('filter + indexOf  O(n²)', () => slowDuplicates(data));
  time('Set               O(n)', () => findDuplicates(data));
}

// linear search vs binary search on a sorted array of one million numbers
const sorted = Array.from({ length: 1_000_000 }, (_, i) => i * 2);
const targets = Array.from({ length: 1_000 }, () => Math.floor(Math.random() * 2_000_000));
console.log('1,000 lookups in a sorted array of 1,000,000');
time('indexOf           O(n)', () => targets.forEach((t) => sorted.indexOf(t)));
time('binary search     O(log n)', () => targets.forEach((t) => binarySearch(sorted, t)));

// sort with and without a compare function
console.log('sort without a compare function compares strings:');
console.log('  [10, 9, 1, 100].sort()                ->', [10, 9, 1, 100].sort());
console.log('  [10, 9, 1, 100].sort((a, b) => a - b) ->', [10, 9, 1, 100].sort((a, b) => a - b));
