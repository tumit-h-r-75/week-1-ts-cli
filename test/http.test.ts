import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchJson } from '../src/http.js';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

/** fake fetch that gives the answers in order, one per call */
function answers(...list: Array<() => Response>) {
  const fn = vi.fn(async () => {
    const next = list.shift();
    if (!next) throw new Error('more calls than expected');
    return next();
  });
  vi.stubGlobal('fetch', fn);
  return fn;
}

const fast = { timeoutMs: 1000, retryDelayMs: 0 };

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('fetchJson retries', () => {
  it('tries again after a 503 and returns the second answer', async () => {
    const fetchMock = answers(() => json({ error: 'busy' }, 503), () => json({ ok: true }));
    await expect(fetchJson('https://x.test', { ...fast, retries: 1 })).resolves.toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('tries again after a network error', async () => {
    const fetchMock = answers(
      () => {
        throw new TypeError('fetch failed');
      },
      () => json({ ok: true }),
    );
    await expect(fetchJson('https://x.test', { ...fast, retries: 1 })).resolves.toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('does not retry a 404', async () => {
    const fetchMock = answers(() => json({ error: 'Not found' }, 404));
    await expect(fetchJson('https://x.test', { ...fast, retries: 2 })).rejects.toThrow('404 Not Found');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('gives up after the allowed retries', async () => {
    const fetchMock = answers(
      () => json({}, 502),
      () => json({}, 502),
    );
    await expect(fetchJson('https://x.test', { ...fast, retries: 1 })).rejects.toThrow('502 Bad Gateway');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('does not retry unless asked', async () => {
    const fetchMock = answers(() => json({}, 500));
    await expect(fetchJson('https://x.test', fast)).rejects.toThrow('500 Internal Server Error');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
