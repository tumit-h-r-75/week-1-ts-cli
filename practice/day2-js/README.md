# Day 2: JavaScript basics and modern syntax

Ten small examples, each run with `node <file>` (all output: [output.txt](output.txt),
`bash run-all.sh` runs them again). For the event loop ones I wrote my guess in the file
**before** running it, then the real order.

| File | What it shows |
| --- | --- |
| [01-scope.js](01-scope.js) | `var` leaks out of blocks; `var` in a loop is shared by all callbacks (`[3,3,3]`), `let` is not (`[0,1,2]`) |
| [02-hoisting.js](02-hoisting.js) | function declarations can be called before their line, a `const` arrow function can't (TDZ error) |
| [03-closure-counter.js](03-closure-counter.js) | counter with a private `count` kept alive by a closure |
| [04-once.js](04-once.js) | `once(fn)`: second call returns the first result |
| [05-memoize.js](05-memoize.js) | `memoize(fn)` with a `Map`; memoized fibonacci. Surprise: `fib(80)` lost its last digit (bigger than `Number.MAX_SAFE_INTEGER`), BigInt fixes it |
| [06-this-bind.js](06-this-bind.js) | `this` in regular vs arrow functions, `call` / `apply` / `bind` |
| [07-prototype-class.js](07-prototype-class.js) | `class` + `extends` is the prototype chain underneath |
| [08-event-loop.js](08-event-loop.js) | sync -> microtasks (promises) -> macrotask (setTimeout). My guess was wrong about the order of two microtasks |
| [09-async-order.js](09-async-order.js) | an `async` function runs synchronously until its first `await` (I got this wrong) |
| [10-immutability.js](10-immutability.js) | update with spread / map instead of changing the object; `??` vs `||` |
| [orders-report.js](orders-report.js) | 20 orders: total revenue, revenue per customer, top 3, with `filter` / `reduce` / `map` / `sort` on a copy, no `for` loop; data is frozen to prove nothing is changed |

Things I want to remember:

- The event loop: run all sync code, then **all** microtasks (promise callbacks, `queueMicrotask`,
  code after `await`), then **one** macrotask (`setTimeout`, I/O), then microtasks again...
- `[...orders].sort()` and not `orders.sort()`: `sort` changes the array in place.
- `value ?? fallback` only replaces `null`/`undefined`; `value || fallback` also replaces `0` and `''`.
