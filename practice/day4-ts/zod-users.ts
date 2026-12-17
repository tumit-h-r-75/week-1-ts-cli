// Day 4: TypeScript types disappear when the code runs, so data from another
// API is checked with Zod first.
//   npx tsx practice/day4-ts/zod-users.ts
import { z } from 'zod';

const User = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1),
  username: z.string(),
  email: z.email(),
  website: z.string(),
  address: z.object({
    city: z.string(),
    // the API sends coordinates as strings, coerce turns them into numbers
    geo: z.object({ lat: z.coerce.number(), lng: z.coerce.number() }),
  }),
});
type User = z.infer<typeof User>; // the type comes from the schema, no second copy

const res = await fetch('https://jsonplaceholder.typicode.com/users', {
  signal: AbortSignal.timeout(5000),
});
const raw: unknown = await res.json();

const users = z.array(User).safeParse(raw);
if (!users.success) {
  console.error(z.prettifyError(users.error));
  process.exit(1);
}
const list: User[] = users.data;
console.table(list.slice(0, 5).map((u) => ({ name: u.name, email: u.email, city: u.address.city, lat: u.address.geo.lat })));

// what happens with bad data: a broken copy of user 1
const broken: unknown = { ...list[0], email: 'not-an-email', address: { city: 42, geo: { lat: 'north', lng: 1 } } };
const check = User.safeParse(broken);
if (!check.success) {
  console.log('\nBroken user rejected:');
  console.log(z.prettifyError(check.error));
}

// parse() throws instead of returning a result
try {
  User.parse({ id: -1 });
} catch (error) {
  console.log('\nparse() threw a', error instanceof z.ZodError ? 'ZodError' : 'different error', 'with',
    error instanceof z.ZodError ? error.issues.length : '?', 'issues');
}
