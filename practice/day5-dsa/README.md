# Day 5: Map, Set, Big-O and a timer leak

- [problems.ts](problems.ts): the six Map/Set problems. Each has its Big-O and the slower first idea in a comment.
- [structures.ts](structures.ts): `Stack`, `Queue` (dequeue is O(1)), bracket check with a stack, and binary search.
- [problems.test.ts](problems.test.ts): tests for all of the above (`npm test` runs them with the CLI tests).
- [timing.ts](timing.ts): times the O(n²) and O(n) versions, and linear search against binary search.
- [interval-leak.ts](interval-leak.ts): the setInterval leak and the fix.

Saved output: [output.txt](output.txt).

## Problems and complexity

| Problem | Approach | Time | Extra memory |
| --- | --- | --- | --- |
| Two sum | Map of value → index, one pass | O(n) | O(n) |
| Find duplicates | `seen` Set + `dupes` Set | O(n) | O(n) |
| Word count | Map word → count, then sort the entries | O(n + k log k) | O(k) words |
| Group orders by customer | Map customer → orders[] | O(n) | O(n) |
| First unique character | count in a Map, then a second pass | O(n) | O(alphabet) |
| Merge two sorted lists | two pointers | O(n + m) | O(n + m) |

## What the timing showed

Finding duplicates with `filter` + `indexOf` and with a Set (numbers will vary per run):

| n | filter + indexOf | Set |
| --- | --- | --- |
| 1,000 | 0.8 ms | 0.4 ms |
| 10,000 | 50.7 ms | 1.6 ms |
| 50,000 | 1,328 ms | 6.7 ms |

At 1,000 items the slow version doesn't matter. From 10,000 to 50,000 it took about 26× longer
for 5× the data, which is what O(n²) predicts. The Set version grew about 4×.

1,000 lookups in a sorted array of a million numbers: `indexOf` took 1,064 ms, and binary search took 1 ms.

`[10, 9, 1, 100].sort()` gives `[1, 10, 100, 9]` because without a compare function it compares
strings. Use `sort((a, b) => a - b)`. `sort` also changes the array in place. In the CLI,
`sortReports` copies the array first (`[...reports].sort(...)`), or use `toSorted`.

## The interval leak

`interval-leak.ts` creates 500 "widgets" per page. Each has a `setInterval` and a listener on a shared
emitter. It removes the page three times:

```
without cleanup:
  after page 1 removed     timers:  500  listeners:  500  heap:  13.2 MB
  after page 3 removed     timers: 1500  listeners: 1500  heap:  25.6 MB

with clearInterval + bus.off():
  after page 1 removed     timers:    0  listeners:    0  heap:   7.1 MB
  after page 3 removed     timers:    0  listeners:    0  heap:   7.3 MB
```

Even after the widgets array is emptied, the running interval and the listener still reference
the callbacks. The callbacks close over each widget's `readings` array, so garbage collection can't
free them. The heap grows by about 6 MB per page and the timers keep firing. The fix is to keep the
handle that `setInterval` returns and call `clearInterval(handle)` in `destroy()`, and to remove the
listener with the same function reference that was added. In React this is the cleanup function
returned from `useEffect`.

The leaked timers in the first run can't be stopped any more, because nobody kept their handles.
The script keeps a list (`demoTeardown`) only so it can exit.
