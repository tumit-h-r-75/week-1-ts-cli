// Day 5: stack, queue and binary search.

/** Last in, first out. push and pop on an array are both O(1). */
export class Stack<T> {
  #items: T[] = [];
  push(item: T): void {
    this.#items.push(item);
  }
  pop(): T | undefined {
    return this.#items.pop();
  }
  peek(): T | undefined {
    return this.#items.at(-1);
  }
  get size(): number {
    return this.#items.length;
  }
}

/**
 * First in, first out. array.shift() moves every remaining item, so it is O(n).
 * Keeping a head index makes dequeue O(1); the used part is dropped now and then.
 */
export class Queue<T> {
  #items: T[] = [];
  #head = 0;
  enqueue(item: T): void {
    this.#items.push(item);
  }
  dequeue(): T | undefined {
    if (this.#head >= this.#items.length) return undefined;
    const item = this.#items[this.#head++];
    if (this.#head > 1024 && this.#head * 2 > this.#items.length) {
      this.#items = this.#items.slice(this.#head);
      this.#head = 0;
    }
    return item;
  }
  get size(): number {
    return this.#items.length - this.#head;
  }
}

/** Stack use: are the brackets balanced? "([]{})" yes, "([)]" no. O(n). */
export function isBalanced(text: string): boolean {
  const pairs: Record<string, string> = { ')': '(', ']': '[', '}': '{' };
  const stack = new Stack<string>();
  for (const ch of text) {
    if (ch === '(' || ch === '[' || ch === '{') stack.push(ch);
    else if (ch in pairs && stack.pop() !== pairs[ch]) return false;
  }
  return stack.size === 0;
}

/**
 * Binary search on a sorted array: index of target, or -1.
 * Each step halves the range, so O(log n): about 17 steps for 100,000 items.
 */
export function binarySearch(sorted: readonly number[], target: number): number {
  let lo = 0;
  let hi = sorted.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >>> 1;
    const value = sorted[mid]!;
    if (value === target) return mid;
    if (value < target) lo = mid + 1;
    else hi = mid - 1;
  }
  return -1;
}
