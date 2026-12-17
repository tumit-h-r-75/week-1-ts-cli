# Day 3: Async JavaScript and the browser

Run with `npx tsx <file>`. Output from my machine: [output.txt](output.txt).

| File | What it shows |
| --- | --- |
| [jsonplaceholder.ts](jsonplaceholder.ts) | 5 users at the same time (`allSettled`, user 999 gives 404 and the other 4 still show), then their posts at the same time (`Promise.all`), a 3 s limit with `AbortController`, a slow request cancelled, and a domain that doesn't exist |
| [all-vs-allsettled.ts](all-vs-allsettled.ts) | `all` rejects at the first failure (after 200 ms, not 300), `allSettled` gives every result, `race` for a timeout, `any` takes the first success |
| [sequential-vs-parallel.ts](sequential-vs-parallel.ts) | 5 requests with `await` in a `for` loop: ~1160 ms; with `Promise.all`: ~375 ms; and what you get when you forget `await` |
| [search-box/](search-box) | plain JS search box (see below) |

Things that surprised me:

- `fetch` does **not** throw on 404 or 500. It only throws when there is no response at all
  (DNS error, offline, aborted). You have to check `res.ok` yourself.
- `return await res.json()` inside `try` matters: with only `return res.json()` a broken body
  would reject after the function left the `try`, and the `catch` wouldn't see it.
- The timer from `setTimeout(() => controller.abort(), 3000)` must be cleared in `finally`,
  otherwise it keeps the process alive after the request finished.

## Search box (no React, no library)

Open [search-box/index.html](search-box/index.html) in a browser. It searches products on
`dummyjson.com`.

- **Debounce**: waits until typing stops for 300 ms, so "phone" is 1 request, not 5.
- **Cancel old requests**: each new search aborts the previous `fetch`, so a slow answer for
  "pho" can't replace the answer for "phone".
- **Event delegation**: one click listener on the `<ul>`; clicks on any `<li>` bubble up to it,
  even for items added later.
- `createElement` + `textContent` instead of `innerHTML`, so text from the API can't inject HTML.
- `preventDefault()` on the form so Enter doesn't reload the page.
- **localStorage** keeps the last 5 searches. OK for this, but never for tokens or passwords:
  any script on the page can read localStorage.
- **IntersectionObserver** watches an empty `<div>` under the list and loads the next 10
  products when it becomes visible (infinite scroll).
