// Day 4 practice: Order types, a Result type, type guards and utility types.
//   npx tsx practice/day4-ts/order-types.ts

// only these values are allowed; 'payed' is a compile error
type OrderStatus = 'pending' | 'paid' | 'shipped' | 'cancelled';

interface OrderLine {
  sku: string;
  qty: number;
  unitPrice: number;
}

interface Order {
  id: number;
  customer: { name: string; email: string };
  status: OrderStatus;
  lines: OrderLine[];
  paidAt?: Date; // only paid / shipped orders have it
}

// ---- Result<T>: success and failure are different shapes, `ok` tells them apart
type Result<T, E = string> = { ok: true; data: T } | { ok: false; error: E };

function divide(a: number, b: number): Result<number> {
  return b === 0 ? { ok: false, error: 'division by zero' } : { ok: true, data: a / b };
}

const r = divide(10, 4);
if (r.ok) console.log('divide ->', r.data); // TypeScript knows `data` exists here
else console.log('divide ->', r.error); // and `error` here

// ---- type guard: after isPaid(o) TypeScript knows paidAt is a Date
type PaidOrder = Order & { status: 'paid' | 'shipped'; paidAt: Date };
const isPaid = (o: Order): o is PaidOrder =>
  (o.status === 'paid' || o.status === 'shipped') && o.paidAt instanceof Date;

// ---- utility types: new types from Order instead of copying fields
type OrderSummary = Pick<Order, 'id' | 'status'> & { customer: string; total: number };
type NewOrder = Omit<Order, 'id' | 'paidAt'>; // what a client sends to create one
type OrderPatch = Partial<Pick<Order, 'status' | 'lines'>>; // PATCH: any of these, or none
type StatusCount = Record<OrderStatus, number>; // must have every status as a key

const orderTotal = (o: Pick<Order, 'lines'>) =>
  o.lines.reduce((sum, l) => sum + l.qty * l.unitPrice, 0);

function summarize(o: Order): OrderSummary {
  return { id: o.id, status: o.status, customer: o.customer.name, total: orderTotal(o) };
}
type SummarizeReturn = ReturnType<typeof summarize>; // same as OrderSummary

function countByStatus(list: Order[]): StatusCount {
  const counts: StatusCount = { pending: 0, paid: 0, shipped: 0, cancelled: 0 };
  for (const o of list) counts[o.status]++;
  return counts;
}

// ---- exhaustive switch: if a new status is added, `never` makes this a compile error
function label(status: OrderStatus): string {
  switch (status) {
    case 'pending':
      return 'waiting for payment';
    case 'paid':
      return 'paid, not shipped';
    case 'shipped':
      return 'on the way';
    case 'cancelled':
      return 'cancelled';
    default: {
      const unreachable: never = status;
      return unreachable;
    }
  }
}

// ---- generics: one function, the caller says what type comes back
interface ApiResponse<T> {
  data: T;
  fetchedAt: Date;
}
function wrap<T>(data: T): ApiResponse<T> {
  return { data, fetchedAt: new Date() };
}
const wrapped = wrap([1, 2, 3]); // ApiResponse<number[]>
console.log('wrap ->', wrapped.data.length, 'items');

// ---- narrowing unknown with typeof / in / instanceof
function describe(value: unknown): string {
  if (typeof value === 'string') return `string of length ${value.length}`;
  if (typeof value === 'number') return `number ${value.toFixed(1)}`;
  if (value instanceof Date) return `date ${value.toISOString().slice(0, 10)}`;
  if (typeof value === 'object' && value !== null && 'status' in value) return 'looks like an order';
  return 'something else';
}

const orders: Order[] = [
  {
    id: 1,
    customer: { name: 'Rahim', email: 'rahim@example.com' },
    status: 'paid',
    paidAt: new Date('2026-11-02'),
    lines: [{ sku: 'TSH-M', qty: 2, unitPrice: 450 }],
  },
  {
    id: 2,
    customer: { name: 'Sumi', email: 'sumi@example.com' },
    status: 'pending',
    lines: [{ sku: 'MUG', qty: 1, unitPrice: 300 }, { sku: 'PEN', qty: 3, unitPrice: 40 }],
  },
];

const newOrder: NewOrder = { customer: { name: 'Karim', email: 'k@example.com' }, status: 'pending', lines: [] };
const patch: OrderPatch = { status: 'cancelled' };
const sample: SummarizeReturn = summarize(orders[1] ?? orders[0]!);

console.log('summaries ->', orders.map(summarize));
console.log('paid ->', orders.filter(isPaid).map((o) => `#${o.id} paid on ${o.paidAt.toISOString().slice(0, 10)}`));
console.log('counts ->', countByStatus(orders));
console.log('labels ->', orders.map((o) => label(o.status)));
console.log('describe ->', [describe('hi'), describe(4.25), describe(new Date('2026-12-01')), describe(orders[0]), describe(null)]);
console.log('newOrder / patch / sample ->', newOrder.status, patch, sample.total);
