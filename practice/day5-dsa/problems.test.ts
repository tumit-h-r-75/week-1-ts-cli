import { describe, expect, it } from 'vitest';
import { findDuplicates, firstUniqueChar, groupBy, mergeSorted, twoSum, wordCount } from './problems.js';
import { binarySearch, isBalanced, Queue, Stack } from './structures.js';

describe('Map / Set problems', () => {
  it('twoSum finds the pair or returns null', () => {
    expect(twoSum([2, 7, 11, 15], 9)).toEqual([0, 1]);
    expect(twoSum([3, 2, 4], 6)).toEqual([1, 2]);
    expect(twoSum([3, 3], 6)).toEqual([0, 1]);
    expect(twoSum([1, 2], 10)).toBeNull();
  });

  it('findDuplicates reports each repeated value once', () => {
    expect(findDuplicates([1, 2, 3, 2, 4, 1, 2])).toEqual([2, 1]);
    expect(findDuplicates(['a', 'b'])).toEqual([]);
  });

  it('wordCount ignores case and punctuation', () => {
    expect(wordCount('The cat and the hat. THE end!')).toEqual([
      ['the', 3],
      ['cat', 1],
      ['and', 1],
      ['hat', 1],
      ['end', 1],
    ]);
    expect(wordCount('...')).toEqual([]);
  });

  it('groupBy keeps the original order inside each group', () => {
    const orders = [
      { id: 1, customer: 'Rahim' },
      { id: 2, customer: 'Sumi' },
      { id: 3, customer: 'Rahim' },
    ];
    const groups = groupBy(orders, (o) => o.customer);
    expect([...groups.keys()]).toEqual(['Rahim', 'Sumi']);
    expect(groups.get('Rahim')?.map((o) => o.id)).toEqual([1, 3]);
  });

  it('firstUniqueChar', () => {
    expect(firstUniqueChar('leetcode')).toBe('l');
    expect(firstUniqueChar('loveleetcode')).toBe('v');
    expect(firstUniqueChar('aabb')).toBeNull();
  });

  it('mergeSorted handles uneven and empty lists', () => {
    expect(mergeSorted([1, 4, 9], [2, 3, 10, 11])).toEqual([1, 2, 3, 4, 9, 10, 11]);
    expect(mergeSorted([], [1, 2])).toEqual([1, 2]);
    expect(mergeSorted([1, 1], [1])).toEqual([1, 1, 1]);
  });
});

describe('stack, queue, binary search', () => {
  it('stack is LIFO and queue is FIFO', () => {
    const s = new Stack<number>();
    const q = new Queue<number>();
    for (const n of [1, 2, 3]) {
      s.push(n);
      q.enqueue(n);
    }
    expect([s.pop(), s.pop(), s.peek()]).toEqual([3, 2, 1]);
    expect([q.dequeue(), q.dequeue(), q.size]).toEqual([1, 2, 1]);
  });

  it('queue still works after it compacts itself', () => {
    const q = new Queue<number>();
    for (let i = 0; i < 5000; i++) q.enqueue(i);
    for (let i = 0; i < 4000; i++) q.dequeue();
    expect(q.size).toBe(1000);
    expect(q.dequeue()).toBe(4000);
  });

  it('isBalanced', () => {
    expect(isBalanced('([]{})')).toBe(true);
    expect(isBalanced('([)]')).toBe(false);
    expect(isBalanced('((')).toBe(false);
    expect(isBalanced('fn(a[0]) { return 1 }')).toBe(true);
  });

  it('binarySearch finds first, middle, last and missing values', () => {
    const sorted = [1, 3, 5, 7, 9, 11];
    expect(binarySearch(sorted, 1)).toBe(0);
    expect(binarySearch(sorted, 7)).toBe(3);
    expect(binarySearch(sorted, 11)).toBe(5);
    expect(binarySearch(sorted, 4)).toBe(-1);
    expect(binarySearch([], 4)).toBe(-1);
  });
});
