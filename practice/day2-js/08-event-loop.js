// MY GUESS before running: 1, 6, 4, 3, 5, 2
// (sync first, then microtasks (promises), then the setTimeout macrotask)
console.log('1 sync');

setTimeout(() => console.log('2 setTimeout 0'), 0);

Promise.resolve()
  .then(() => console.log('3 promise then'))
  .then(() => console.log('5 second then'));

queueMicrotask(() => console.log('4 queueMicrotask'));

console.log('6 sync end');
// ACTUAL: 1, 6, 3, 4, 5, 2
// I was wrong about 3 and 4: both microtasks are queued in the order the code
// ran (the first .then was queued before queueMicrotask). The second .then is
// only queued after the first one finished, so it comes after 4.
