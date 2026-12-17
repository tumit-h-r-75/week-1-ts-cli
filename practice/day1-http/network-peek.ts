// A tiny "DevTools -> Network" in the terminal: loads a page, finds a few of
// the files it would load next (CSS, JS, images) and shows method, URL,
// status and two headers for each.
//   npx tsx practice/day1-http/network-peek.ts https://nodejs.org/en
const page = process.argv[2];
if (!page) {
  console.error('usage: network-peek <url>');
  process.exit(2);
}

interface Row {
  method: string;
  url: string;
  status: number;
  type: string;
  cache: string;
}

async function request(method: 'GET' | 'HEAD', url: string): Promise<{ row: Row; body: string }> {
  const res = await fetch(url, {
    method,
    redirect: 'follow',
    // without this web.dev picked a random language for me
    headers: { 'accept-language': 'en' },
    signal: AbortSignal.timeout(8000),
  });
  const body = method === 'GET' ? await res.text() : '';
  return {
    row: {
      method,
      url: res.url.length > 70 ? `${res.url.slice(0, 67)}...` : res.url,
      status: res.status,
      type: (res.headers.get('content-type') ?? '-').split(';')[0] ?? '-',
      cache: res.headers.get('cache-control') ?? '-',
    },
    body,
  };
}

function assetUrls(html: string, base: string): string[] {
  const found = [
    ...html.matchAll(/<(?:link[^>]+href|script[^>]+src|img[^>]+src)="([^"]+)"/g),
  ].map((m) => m[1] ?? '');
  const absolute = found
    .filter((u) => u && !u.startsWith('data:'))
    .map((u) => new URL(u, base))
    // <link rel="preconnect" href="https://fonts.gstatic.com"> is a hint, not a file
    .filter((u) => u.pathname !== '/')
    .map((u) => u.toString());
  return [...new Set(absolute)].slice(0, 4);
}

const first = await request('GET', page);
const rows: Row[] = [first.row];
const assets = assetUrls(first.body, first.row.url.endsWith('...') ? page : first.row.url);

// the browser also loads these in parallel
const results = await Promise.allSettled(assets.map((u) => request('HEAD', u)));
for (const r of results) {
  if (r.status === 'fulfilled') rows.push(r.value.row);
}

console.log(`\n${page}`);
console.table(rows);
