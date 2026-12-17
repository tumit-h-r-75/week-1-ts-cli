// the inner functions remember `count` after createCounter() returned
function createCounter(start = 0) {
  let count = start;
  return {
    increment: () => ++count,
    decrement: () => --count,
    value: () => count,
  };
}

const a = createCounter();
const b = createCounter(10);
a.increment();
a.increment();
b.decrement();
console.log(a.value(), b.value()); // 2 9, each counter has its own count
console.log(a.count); // undefined, count is private
