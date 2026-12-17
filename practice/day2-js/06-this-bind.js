// regular functions: `this` depends on HOW they are called
// arrow functions: `this` comes from where they are written
const user = {
  name: 'Tumit',
  regular() {
    return this?.name;
  },
  arrowInside() {
    const inner = () => this.name; // takes this from arrowInside
    return inner();
  },
};

console.log(user.regular()); // Tumit (called on user)
const detached = user.regular;
console.log(detached()); // undefined (no object in front; modules are strict mode)
console.log(user.arrowInside()); // Tumit

function introduce(greeting, mark) {
  return `${greeting}, I am ${this.name}${mark}`;
}
const other = { name: 'Rahim' };
console.log(introduce.call(other, 'Hi', '!')); // call: args one by one
console.log(introduce.apply(other, ['Hello', '?'])); // apply: args as an array
const bound = introduce.bind(user, 'Hey'); // bind: new function with fixed this
console.log(bound('.'));
