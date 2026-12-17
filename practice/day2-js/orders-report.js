// Revenue report with map / filter / reduce only: no for loops, the input is not changed.
import { orders } from './orders.js';

// cancelled and pending orders are not revenue
const counted = orders.filter(({ status }) => status === 'paid' || status === 'shipped');

const totalRevenue = counted.reduce((sum, { total }) => sum + total, 0);

const revenueByCustomer = counted.reduce(
  (acc, { customer, total }) => ({ ...acc, [customer]: (acc[customer] ?? 0) + total }),
  {},
);

const top3 = [...orders] // copy first, sort() changes the array it is called on
  .sort((a, b) => b.total - a.total)
  .slice(0, 3)
  .map(({ id, customer, total }) => `#${id} ${customer} ${total}`);

const allHaveItems = orders.every((o) => o.items > 0);
const anyBig = orders.some((o) => o.total > 5000);
const firstPending = orders.find((o) => o.status === 'pending');

console.log('Total revenue (paid + shipped):', totalRevenue);
console.log('Revenue per customer:', revenueByCustomer);
console.log('Top 3 orders:', top3);
console.log({ allHaveItems, anyBig, firstPending: firstPending?.id });
console.log('Original first order still id', orders[0].id, '- array frozen:', Object.isFrozen(orders));
