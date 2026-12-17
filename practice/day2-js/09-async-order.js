// MY GUESS: A, C, E, B, D
async function work() {
  console.log('B inside async, before await'); // runs right away, synchronously
  await null; // everything after this is a microtask
  console.log('D after await');
}

console.log('A start');
setTimeout(() => console.log('F timeout'), 0);
work();
console.log('C after calling work()');
Promise.resolve().then(() => console.log('E then'));
// ACTUAL: A, B, C, D, E, F
// The body of an async function runs synchronously until the first await,
// so B comes before C. I forgot that and also forgot the timeout (F).
