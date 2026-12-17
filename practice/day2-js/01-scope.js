// let/const live in the nearest { }, var lives in the whole function
function scopes() {
  if (true) {
    var a = 'var';
    let b = 'let';
    const c = 'const';
  }
  console.log(a); // 'var' leaks out of the if
  console.log(typeof b, typeof c); // undefined undefined
}
scopes();

// classic bug: var is shared by every callback, let makes a new binding per loop
const withVar = [];
for (var i = 0; i < 3; i++) withVar.push(() => i);
const withLet = [];
for (let j = 0; j < 3; j++) withLet.push(() => j);
console.log('var:', withVar.map((f) => f())); // [3, 3, 3]
console.log('let:', withLet.map((f) => f())); // [0, 1, 2]
