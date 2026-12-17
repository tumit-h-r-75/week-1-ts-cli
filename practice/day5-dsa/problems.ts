// Day 5: six small problems with Map and Set.
// n = length of the input. Each one has a slower first idea noted above it.

/**
 * Two sum: indexes of two numbers that add up to target.
 * First idea: two nested loops, O(n²).
 * Map of value -> index: one pass, O(n) time, O(n) extra memory.
 */
export function twoSum(nums: readonly number[], target: number): [number, number] | null {
  const seen = new Map<number, number>();
  for (const [i, n] of nums.entries()) {
    const j = seen.get(target - n);
    if (j !== undefined) return [j, i];
    seen.set(n, i);
  }
  return null;
}

/**
 * Values that appear more than once, each reported once, in the order they repeat.
 * First idea: nums.filter((n, i) => nums.indexOf(n) !== i), O(n²) because indexOf is a loop.
 * Two Sets: O(n).
 */
export function findDuplicates<T>(items: readonly T[]): T[] {
  const seen = new Set<T>();
  const dupes = new Set<T>();
  for (const item of items) {
    if (seen.has(item)) dupes.add(item);
    else seen.add(item);
  }
  return [...dupes];
}

/**
 * Count words, case-insensitive, punctuation ignored. O(n) over the characters.
 * Returned most frequent first; ties keep first-seen order (sort is stable).
 */
export function wordCount(text: string): Array<[string, number]> {
  const counts = new Map<string, number>();
  for (const word of text.toLowerCase().match(/[\p{L}\p{N}']+/gu) ?? []) {
    counts.set(word, (counts.get(word) ?? 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1]);
}

/**
 * Group orders by customer. O(n). Map keeps insertion order, an object would too for
 * string keys, but Map works with any key type and has .size.
 */
export function groupBy<T, K>(items: readonly T[], keyOf: (item: T) => K): Map<K, T[]> {
  const groups = new Map<K, T[]>();
  for (const item of items) {
    const key = keyOf(item);
    const group = groups.get(key);
    if (group) group.push(item);
    else groups.set(key, [item]);
  }
  return groups;
}

/**
 * First character that appears exactly once, or null.
 * Two passes over the string: count, then find. O(n).
 */
export function firstUniqueChar(text: string): string | null {
  const counts = new Map<string, number>();
  for (const ch of text) counts.set(ch, (counts.get(ch) ?? 0) + 1);
  for (const ch of text) if (counts.get(ch) === 1) return ch;
  return null;
}

/**
 * Merge two sorted lists into one sorted list.
 * First idea: [...a, ...b].sort(), O((n+m) log(n+m)).
 * Two pointers: O(n + m), because both inputs are already sorted.
 */
export function mergeSorted(a: readonly number[], b: readonly number[]): number[] {
  const out: number[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    // the `!` is safe: the loop condition keeps i and j in range
    if (a[i]! <= b[j]!) out.push(a[i++]!);
    else out.push(b[j++]!);
  }
  return out.concat(a.slice(i), b.slice(j));
}
