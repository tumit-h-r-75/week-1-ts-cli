# Day 4: strict TypeScript and Zod

Run with `npx tsx practice/day4-ts/<file>.ts`. Saved output: [output.txt](output.txt).
`npx tsc --noEmit` checks everything with the strict settings from `tsconfig.json`.

## Files

- `orders-report.ts`: Day 2's `orders-report.js` moved to TypeScript. The order data stays in JS;
  [orders.d.ts](../day2-js/orders.d.ts) next to it describes its shape.
- `order-types.ts`: an `OrderStatus` union, `Order`, `Result<T>`, an `isPaid` type guard, utility types
  (`Pick`, `Omit`, `Partial`, `Record`, `ReturnType`), a generic `wrap<T>`, narrowing with
  `typeof` / `instanceof` / `in`, and a switch that uses `never` so a new status can't be forgotten.
- `zod-users.ts`: fetches the JSONPlaceholder users and checks them with a Zod schema before using them.
  Then it feeds the schema a broken user on purpose to see the errors.

## What strict mode caught in the JS report

When I renamed the file to `.ts`, `tsc` showed exactly two errors:

```
orders-report.ts(10,57): error TS7053: Element implicitly has an 'any' type because expression
  of type 'string' can't be used to index type '{}'.
orders-report.ts(27,46): error TS2532: Object is possibly 'undefined'.
```

1. `reduce((acc, ...) => ..., {})`: TypeScript reads the start value `{}` as an object with no keys,
   so `acc[customer]` is not allowed. The fix is `reduce<Record<string, number>>(...)`.
2. `orders[0].id`: with `noUncheckedIndexedAccess`, reading by index can give `undefined`
   (the array could be empty). The fix is `orders[0]?.id`. In JS this would crash at runtime on an empty list.

The `.d.ts` also marks orders `readonly`, so `orders[1].status = 'paid'` is now a compile error.
In JS the same line only failed at runtime, and only because I had used `Object.freeze`.

## Notes

- **unknown vs any**: `any` switches checking off; you can call anything on it and nothing complains.
  `unknown` means "I don't know yet". You must narrow it (`typeof`, `instanceof`, a Zod parse) before
  using it. `fetchJson` in the CLI returns `unknown` for this reason.
- **interface vs type**: both describe an object. An interface can be extended or merged later, which is
  handy for objects and classes. Only `type` can do unions like `'paid' | 'shipped'` and mapped types.
- **Types are gone at runtime.** `const user: User = await res.json()` compiles fine even if the API sends
  something else. That is why outside data goes through Zod: `z.infer` gives the type, and `safeParse`
  checks the real value.
- The API sends `geo.lat` as a string. `z.coerce.number()` turns it into a number. For `'north'`
  that gives `NaN`, and Zod rejects it ("expected number, received NaN").
- `safeParse` returns `{ success, data | error }` (like my `Result` type); `parse` throws a `ZodError`.
  `z.prettifyError` turns the issues into readable lines.
- The exhaustive switch: if I add `'refunded'` to `OrderStatus`, the `const unreachable: never = status`
  line stops compiling until I handle it.
