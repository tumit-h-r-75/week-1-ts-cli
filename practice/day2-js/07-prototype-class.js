// class is nicer syntax over prototypes
class Animal {
  constructor(name) {
    this.name = name;
  }
  speak() {
    return `${this.name} makes a sound`;
  }
}
class Dog extends Animal {
  speak() {
    return `${super.speak()}: woof`;
  }
}

const d = new Dog('Bhulu');
console.log(d.speak());
console.log(Object.getPrototypeOf(d) === Dog.prototype); // true
console.log(Object.getPrototypeOf(Dog.prototype) === Animal.prototype); // true
console.log(Object.hasOwn(d, 'name'), Object.hasOwn(d, 'speak')); // true false (speak is on the prototype)

// the same thing without class
function Cat(name) {
  this.name = name;
}
Cat.prototype.speak = function () {
  return `${this.name} says meow`;
};
console.log(new Cat('Mini').speak());
