// once(fn): runs fn the first time, then always returns the first result
function once(fn) {
  let called = false;
  let result;
  return (...args) => {
    if (!called) {
      called = true;
      result = fn(...args);
    }
    return result;
  };
}

const connect = once((url) => {
  console.log(`connecting to ${url}...`);
  return { url, connectedAt: Date.now() };
});
const c1 = connect('db://one');
const c2 = connect('db://two'); // ignored
console.log(c1 === c2, c2.url); // true db://one
