// memoize(fn): remembers results by argument so slow work runs once
function memoize(fn) {
  const cache = new Map();
  return (n) => {
    if (cache.has(n)) return cache.get(n);
    const value = fn(n);
    cache.set(n, value);
    return value;
  };
}

let calls = 0;
const slowSquare = (n) => {
  calls++;
  for (let i = 0; i < 1e6; i++); // pretend this is expensive
  return n * n;
};
const fastSquare = memoize(slowSquare);
console.log(fastSquare(9), fastSquare(9), fastSquare(9), 'calls:', calls); // 81 81 81 calls: 1

// memoized fibonacci: O(n) instead of O(2^n)
const fib = memoize((n) => (n < 2 ? n : fib(n - 1) + fib(n - 2)));
console.log('fib(80) =', fib(80));
// fib(80) above prints ...684 but the real answer is 23416728348467685.
// It is bigger than Number.MAX_SAFE_INTEGER (2^53 - 1), so the last digit is lost.
// BigInt keeps it exact:
const fibBig = memoize((n) => (n < 2 ? BigInt(n) : fibBig(n - 1) + fibBig(n - 2)));
console.log('fib(80) as BigInt =', fibBig(80).toString(), '| safe up to', Number.MAX_SAFE_INTEGER);
