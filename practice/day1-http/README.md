# Day 1: How the web actually works

## From typing a URL to seeing the page (my 5-minute version)

1. **URL is parsed**: `https://nodejs.org/en` -> scheme `https`, host `nodejs.org`, path `/en`.
2. **DNS**: the browser needs an IP address for `nodejs.org`. It checks its cache, the OS
   cache, then asks a DNS resolver, which asks the root -> `.org` -> nodejs.org's name servers.
3. **TCP**: opens a connection to that IP on port 443 (3-way handshake: SYN, SYN-ACK, ACK).
4. **TLS**: client and server agree on keys, the server proves it is nodejs.org with its
   certificate. From now on everything is encrypted.
5. **HTTP request**: `GET /en` with headers like `Host`, `Accept`, `Accept-Language`, `Cookie`.
6. **Server answers**: status line (`200 OK`), headers (`Content-Type: text/html`,
   `Cache-Control`, `Set-Cookie`...) and the HTML body.
7. **Browser builds the page**: parses HTML into the DOM, finds CSS, JS, fonts and images and
   requests them too (in parallel, over the same connection with HTTP/2), builds the CSSOM,
   runs JS, lays out and paints.
8. Next visit: many of those files come from the **cache** instead of the network.

## Methods and status codes I need to know

| Method | Meaning | Changes data? |
| --- | --- | --- |
| GET | read | never |
| POST | create | yes |
| PUT | replace the whole thing | yes, same result if repeated |
| PATCH | change part of it | yes |
| DELETE | remove | yes, same result if repeated |

`200` OK, `201` Created, `204` No Content, `301/302` redirect, `304` Not Modified (use your cache),
`400` bad input, `401` not logged in, `403` logged in but not allowed, `404` not found,
`409` conflict, `422` validation failed, `429` too many requests, `500` server bug,
`502/503` the server behind a proxy is down or overloaded.

## Headers and cookies

- `Content-Type`: what the body is (`application/json`, `text/html`).
- `Authorization: Bearer <token>`: who I am.
- `Cache-Control`: how long the answer can be reused.
- `Set-Cookie` (server -> browser) and `Cookie` (browser -> server).
  `HttpOnly` = JavaScript can't read it (protects session cookies from XSS),
  `Secure` = only over HTTPS, `SameSite=Lax/Strict` = not sent on most cross-site requests (CSRF).

## CORS

The browser blocks JavaScript on site A from **reading** a response from site B unless B says
it's allowed with `Access-Control-Allow-Origin: <A>`. The server gives permission, the browser
enforces it (curl and servers don't care about CORS). For "non-simple" requests (PUT, DELETE,
custom headers, JSON content type) the browser first sends an `OPTIONS` **preflight** and only
sends the real request if the answer allows that method and those headers.

I tried it with a server without any framework: [server.ts](server.ts), [page.html](page.html),
requests in [demo.sh](demo.sh), output in [demo-output.txt](demo-output.txt):

- allowed origin -> `Access-Control-Allow-Origin: http://localhost:4311`
- other origin -> the header is missing. The response is still 200, but a browser would refuse
  to give it to the page. **CORS is not a security wall for the server**, only for browsers.
- preflight `OPTIONS` -> `204` with `Allow-Methods: GET, PUT`, `Allow-Headers: Content-Type, X-Demo`,
  `Max-Age: 600` (the browser can skip the preflight for 10 minutes).

## Caching

- `ETag` = a fingerprint of the response. Next time the browser sends `If-None-Match: <etag>`;
  if nothing changed the server answers **304 with no body**. In my demo: first `200`, then `304`,
  and after a `PUT` changed the data, the old ETag got `200` again with a new ETag.
- `Cache-Control: max-age=10` = use it for 10 s without asking at all.

## Network tab practice

I wrote [network-peek.ts](network-peek.ts), a small terminal version of DevTools -> Network:
it loads a page, finds a few files the page loads next, and requests them.
Output for nodejs.org, developer.mozilla.org and web.dev: [network-log.txt](network-log.txt).

What I noticed:

- The **HTML** has a short or no cache: nodejs.org `max-age=0, must-revalidate`, web.dev
  `no-cache`, MDN `max-age=3600`. HTML must update quickly after a deploy.
- **CSS, JS and fonts** have file names with a hash (`3hf_vn7gj-rxh.css`) and
  `max-age=31536000, immutable` (one year). A new deploy makes a new file name, so a long cache is safe.
- web.dev answered with a random language until I sent `Accept-Language: en`: headers really
  change the response.
- `<link rel="preconnect" href="https://fonts.gstatic.com">` is not a file, it tells the browser
  to start DNS + TCP + TLS early. Requesting it gave a 404, so the script skips those now.
