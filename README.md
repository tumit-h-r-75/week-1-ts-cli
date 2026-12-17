# Week 1: how the web works, JavaScript and strict TypeScript

This is week 1 of my 12-week backend plan. The week's project is **pkgcheck**, a command-line tool
written in strict TypeScript. It compares npm packages using three public APIs. All requests run at
the same time, every response goes through a Zod check, and timeouts and errors are handled.
The result is printed as a table. The daily practice is in [practice/](practice/).

## pkgcheck

```
$ npx tsx src/cli.ts zod yup joi valibot
Package  Version  Weekly downloads  Unpacked size  Deps  License       Known vulns
-------  -------  ----------------  -------------  ----  ------------  -----------
zod      4.6.7         504,975,027         5.9 MB     0  MIT                     0
valibot  1.6.0          41,049,689         1.8 MB     0  MIT                     0
joi      18.3.2         36,694,896         1.8 MB     7  BSD-3-Clause            0
yup      1.7.1          18,185,507       264.1 kB     4  MIT                     0

4 checked, 0 failed in 1.42s
```

With a vulnerable version, a package that doesn't exist and a timeout:

```
$ npx tsx src/cli.ts express fastify koa lodash@4.17.20 not-a-real-pkg-xyz --sort size
...
! lodash@4.17.20 has known vulnerabilities:
  - GHSA-29mw-wpgm-hmr9: Regular Expression Denial of Service (ReDoS) in lodash
  - GHSA-35jh-r3h4-6jhm: Command Injection in lodash
  ...
Could not check 1 package(s):
  x not-a-real-pkg-xyz: npm registry: 404 Not Found

$ npx tsx src/cli.ts zod --timeout 150
  x zod: npm registry: no response after 150 ms
```

The full runs are in [docs/sample-runs.txt](docs/sample-runs.txt).

### Run it

Requires Node 20 or newer.

```bash
npm install
npx tsx src/cli.ts zod yup joi valibot       # or: npm start -- zod yup
npx tsx src/cli.ts lodash@4.17.20 --json
npm test                                     # vitest, no real network calls
npm run typecheck                            # tsc --noEmit, strict
npm run build && node dist/cli.js zod        # compiled version
```

Options: `--timeout <ms>` (100–60000, default 5000), `--sort downloads|size|deps|vulns|name`,
`--json`, `-h/--help`. Exit codes: `0` all checked, `1` some packages failed, `2` wrong arguments.

### How it works

```
cli.ts ── parseCli (args.ts: node:util parseArgs + Zod for the flags)
   │
   └─ checkAll ── Promise.allSettled ─┬─ checkPackage("zod")
                                      ├─ checkPackage("yup")      all packages at once
                                      └─ ...
checkPackage:
   Promise.all ─┬─ GET registry.npmjs.org/<name>/<version|latest>    these two at once
                └─ GET api.npmjs.org/downloads/point/last-week/<name>
   then POST api.osv.dev/v1/query  {name, exact version}             needs the version first
```

| File | What it does |
| --- | --- |
| [src/http.ts](src/http.ts) | `fetchJson()`: fetch with `AbortSignal.timeout`, non-2xx becomes `HttpError`, one retry on 5xx/network errors. It returns `unknown`, never `any` |
| [src/errors.ts](src/errors.ts) | `HttpError`, `TimeoutError`, `NetworkError`, `DataShapeError` so each failure says what happened |
| [src/schemas.ts](src/schemas.ts) | Zod schemas for the three APIs. Types come from `z.infer`, so schema and type can't drift |
| [src/check.ts](src/check.ts) | builds a `PackageReport` for one package, and `checkAll` for many |
| [src/format.ts](src/format.ts) | number/byte formatting, sorting (on a copy), the text table |
| [src/args.ts](src/args.ts), [src/spec.ts](src/spec.ts) | flags and `name@version` parsing, returning a `Result` instead of throwing |
| [test/](test/) | Tests (31 after the week 2 PRs). `fetch` is replaced with a fake, so they cover bad data, timeouts and one failing package without the internet |

Some decisions:

- **`all` inside one package, `allSettled` across packages.** A package report needs both the
  registry and the downloads answer, so if one fails the package fails (`Promise.all`). But one
  misspelled package should not hide the other results, so `checkAll` uses `Promise.allSettled`
  and lists failures separately.
- **`unknown`, then Zod.** `fetchJson` can't know what the server sent. Each result goes through
  `parseWith(schema, data, source)`. If npm ever changes a field, the tool says
  `unexpected data from npm downloads: ✖ Invalid input: expected number...` instead of printing
  `NaN` in the table. A test covers this.
- **Timeouts with `AbortSignal.timeout`** cover both the connection and reading the body. The abort
  error turns into `TimeoutError` ("no response after 150 ms").
- **HTTP/2 responses have an empty `statusText`.** My first test expected "404 Not Found" and got "404".
  `HttpError` now falls back to Node's `STATUS_CODES`.
- tsconfig: `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `verbatimModuleSyntax`.
  There is no `any` in `src/`.

## Daily practice

| Day | Topic | Folder | Main things in it |
| --- | --- | --- | --- |
| 1 | HTTP, DNS/TCP/TLS, status codes, headers, cookies, CORS, caching | [day1-http](practice/day1-http/) | URL→page write-up, 3 sites' requests logged, a small server showing a CORS preflight and an `ETag` → `304` |
| 2 | scope, hoisting, closures, `this`, prototypes, event loop, array methods | [day2-js](practice/day2-js/) | 10 examples with my guessed output vs the real output, orders report with map/filter/reduce and no loops |
| 3 | promises, async/await, all vs allSettled, timeouts, DOM | [day3-async](practice/day3-async/) | JSONPlaceholder fetches with a bad URL and an abort, sequential 1161 ms vs parallel 375 ms, a search box in plain JS (debounce, event delegation, AbortController) |
| 4 | strict TypeScript, utility types, narrowing, Zod | [day4-ts](practice/day4-ts/) | Day 2's JS moved to `.ts` (strict found 2 real bugs), Order/Result types, Zod check of real API data |
| 5 | Map/Set, Big-O, stack/queue, binary search, memory leaks | [day5-dsa](practice/day5-dsa/) | 6 problems with tests, O(n²) vs O(n) timing (1,328 ms vs 6.7 ms at 50k), a setInterval leak (heap +6 MB per page) and the fix |

## End of week questions (my answers)

**What happens between typing a URL and seeing the page?** The browser parses the URL, DNS turns the
host into an IP, then a TCP connection and a TLS handshake are made (the certificate proves the
site). It sends an HTTP request and gets a status, headers and HTML back. It parses the HTML, requests
the CSS/JS/images it finds, builds the DOM and CSSOM, runs JS, lays out and paints. More detail is in
[day1-http/README.md](practice/day1-http/README.md).

**In what order do plain code, a resolved Promise and setTimeout run?** First all the plain
(synchronous) code on the call stack. Then every microtask: `.then` callbacks and code after `await`.
Then the next macrotask, such as a `setTimeout` callback, even one with 0 ms. So
`log(1); setTimeout(() => log(2)); Promise.resolve().then(() => log(3)); log(4)` prints 1 4 3 2.
[08-event-loop.js](practice/day2-js/08-event-loop.js) shows this.

**When `Promise.all` and when `Promise.allSettled`?** Use `all` when I need every result and one
failure makes the whole thing useless. It rejects on the first failure, as in one package's
registry + downloads calls. Use `allSettled` when the tasks are independent and I want whatever
succeeded plus a list of what failed, as in checking many packages.

**Why `unknown` instead of `any` for data from an API?** `any` turns type checking off, so
`data.downlods.toFixed()` compiles and crashes at runtime. `unknown` forces me to check the value
first, with a Zod parse or `typeof`. TypeScript types are erased at runtime, so the check has to
happen in code.

## Not done / next

- The search box (Day 3) was written but I only syntax-checked it with `node --check`. I still need to
  try it properly in a browser.
- pkgcheck makes one request per API per package. With many packages it could hit rate limits.
  It retries once on 5xx and network errors, but doesn't handle `429 Retry-After` yet.
