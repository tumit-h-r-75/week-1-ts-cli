// function declarations are hoisted with their body
console.log(sayHi('Tumit'));
function sayHi(name) {
  return `hi ${name}`;
}

// a const arrow function exists only after its line (temporal dead zone)
try {
  greet('Tumit');
} catch (e) {
  console.log(`${e.name}: ${e.message}`);
}
const greet = (name) => `hello ${name}`;

// var is hoisted but undefined until assigned
console.log(early); // undefined, no error
var early = 'now set';
