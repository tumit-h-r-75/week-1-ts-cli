// don't change shared objects, make new ones
const cart = Object.freeze({ items: Object.freeze([{ id: 1, qty: 1 }]), coupon: null });

// wrong: cart.items.push(...) -> TypeError because it is frozen
try {
  cart.items.push({ id: 2, qty: 1 });
} catch (e) {
  console.log('push failed:', e.constructor.name);
}

// right: copy with spread and map
const withItem = { ...cart, items: [...cart.items, { id: 2, qty: 1 }] };
const moreQty = { ...withItem, items: withItem.items.map((i) => (i.id === 1 ? { ...i, qty: 3 } : i)) };

console.log(cart.items.length, withItem.items.length, moreQty.items[0].qty); // 1 2 3
console.log(cart.items[0].qty); // still 1

// ?. and ??: 0 and '' are real values, only null/undefined fall back
const settings = { retries: 0, theme: '', address: null };
console.log(settings.retries ?? 3, settings.retries || 3); // 0 3
console.log(settings.address?.city ?? 'no city'); // no city
