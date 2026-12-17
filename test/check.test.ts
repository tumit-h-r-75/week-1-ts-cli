import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkAll, checkPackage } from '../src/check.js';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });

/** fake fetch that answers by URL, so no test touches the real internet */
function fakeApis(overrides: Record<string, () => Response | Promise<Response>> = {}) {
  return vi.fn(async (input: string | URL | Request) => {
    const url = String(input);
    for (const [part, answer] of Object.entries(overrides)) {
      if (url.includes(part)) return answer();
    }
    if (url.includes('registry.npmjs.org')) {
      return json({
        name: 'zod',
        version: '4.6.7',
        license: 'MIT',
        dist: { unpackedSize: 6_186_000 },
      });
    }
    if (url.includes('api.npmjs.org')) {
      return json({ package: 'zod', downloads: 100, start: '2026-12-09', end: '2026-12-15' });
    }
    if (url.includes('osv.dev')) return json({});
    return json({ error: 'unknown url' }, 500);
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('checkPackage', () => {
  it('combines the three APIs into one report', async () => {
    const fetchMock = fakeApis();
    vi.stubGlobal('fetch', fetchMock);

    const report = await checkPackage({ name: 'zod' }, { timeoutMs: 1000 });

    expect(report).toEqual({
      name: 'zod',
      version: '4.6.7',
      license: 'MIT',
      weeklyDownloads: 100,
      unpackedSize: 6_186_000,
      dependencies: 0,
      deprecated: null,
      vulnerabilities: [],
    });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('refuses data in the wrong shape instead of using it', async () => {
    vi.stubGlobal(
      'fetch',
      fakeApis({ 'api.npmjs.org': () => json({ package: 'zod', downloads: 'lots' }) }),
    );

    await expect(checkPackage({ name: 'zod' }, { timeoutMs: 1000 })).rejects.toThrow(
      /unexpected data from npm downloads/,
    );
  });

  it('gives up when an API is too slow', async () => {
    // answers after 5 s, but stops as soon as the request is aborted
    const slow = vi.fn(
      (_input: string | URL | Request, init?: RequestInit) =>
        new Promise<Response>((resolve, reject) => {
          const timer = setTimeout(() => resolve(json({})), 5000);
          init?.signal?.addEventListener('abort', () => {
            clearTimeout(timer);
            reject(init.signal?.reason);
          });
        }),
    );
    vi.stubGlobal('fetch', slow);

    await expect(checkPackage({ name: 'zod' }, { timeoutMs: 50 })).rejects.toThrow(
      'no response after 50 ms',
    );
  });

  it('passes on the deprecation message from the registry', async () => {
    vi.stubGlobal(
      'fetch',
      fakeApis({
        'registry.npmjs.org': () =>
          json({
            name: 'request',
            version: '2.88.2',
            deprecated: 'request has been deprecated',
            dist: {},
          }),
      }),
    );

    const report = await checkPackage({ name: 'request' }, { timeoutMs: 1000 });
    expect(report.deprecated).toBe('request has been deprecated');
  });
});

describe('checkAll', () => {
  it('keeps the good results when one package fails', async () => {
    vi.stubGlobal(
      'fetch',
      fakeApis({
        'registry.npmjs.org/nope': () => json({ error: 'Not found' }, 404),
        'last-week/nope': () => json({ error: 'not found' }, 404),
      }),
    );

    const { reports, failures } = await checkAll(
      [
        { input: 'zod', spec: { name: 'zod' } },
        { input: 'nope', spec: { name: 'nope' } },
      ],
      { timeoutMs: 1000 },
    );

    expect(reports.map((r) => r.name)).toEqual(['zod']);
    expect(failures).toEqual([{ input: 'nope', reason: 'npm registry: 404 Not Found' }]);
  });
});
