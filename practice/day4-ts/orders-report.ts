// Day 2's orders-report.js moved to TypeScript with "strict": true.
// Renaming it to .ts gave exactly 2 errors (see README):
//   TS7053 on the reduce accumulator `{}` and TS2532 on `orders[0].id`.
//   npx tsx practice/day4-ts/orders-report.ts
import { orders, type Order } from '../day2-js/orders.js';

const counted = orders.filter(({ status }) => status === 'paid' || status === 'shipped');

const totalRevenue = counted.reduce((sum, { total }) => sum + total, 0);

// fix 1: `{}` has no string keys, so tell reduce what the accumulator is
const revenueByCustomer = counted.reduce<Record<string, number>>(
  (acc, { customer, total }) => ({ ...acc, [customer]: (acc[customer] ?? 0) + total }),
  {},
);

const top3 = [...orders]
  .sort((a, b) => b.total - a.total)
  .slice(0, 3)
  .map(({ id, customer, total }) => `#${id} ${customer} ${total}`);

const firstPending: Order | undefined = orders.find((o) => o.status === 'pending');

console.log('Total revenue (paid + shipped):', totalRevenue);
console.log('Revenue per customer:', revenueByCustomer);
console.log('Top 3 orders:', top3);
console.log({ firstPending: firstPending?.id });
// fix 2: with noUncheckedIndexedAccess, orders[0] may be undefined (empty array)
console.log('Original first order still id', orders[0]?.id);

// and the compiler now stops mistakes like these:
// orders[1].status = 'paid';          -> error: readonly
// orders.filter(o => o.status === 'payed') -> error: no overlap with OrderStatus
