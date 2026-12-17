import { describe, expect, it } from 'vitest';
import type { PackageReport } from '../src/check.js';
import { formatBytes, formatNumber, renderTable, sortReports, textReport } from '../src/format.js';

const report = (name: string, downloads: number, size: number | null): PackageReport => ({
  name,
  version: '1.0.0',
  license: 'MIT',
  weeklyDownloads: downloads,
  unpackedSize: size,
  dependencies: 0,
  deprecated: null,
  vulnerabilities: [],
});

describe('format helpers', () => {
  it('formats numbers and sizes', () => {
    expect(formatNumber(504975027)).toBe('504,975,027');
    expect(formatBytes(900)).toBe('900 B');
    expect(formatBytes(270_438)).toBe('264.1 kB');
    expect(formatBytes(6_186_000)).toBe('5.9 MB');
    expect(formatBytes(null)).toBe('-');
  });

  it('sorts without changing the original array', () => {
    const input = [report('a', 10, 300), report('b', 30, null), report('c', 20, 100)];
    const copy = structuredClone(input);
    expect(sortReports(input, 'downloads').map((r) => r.name)).toEqual(['b', 'c', 'a']);
    expect(sortReports(input, 'size').map((r) => r.name)).toEqual(['c', 'a', 'b']); // unknown size last
    expect(input).toEqual(copy);
  });

  it('aligns table columns', () => {
    const table = renderTable(['Name', 'N'], [['zod', '5'], ['valibot', '12']], ['left', 'right']);
    expect(table).toBe(['Name      N', '-------  --', 'zod       5', 'valibot  12'].join('\n'));
  });
});

describe('textReport', () => {
  it('starts with the failures when nothing could be checked', () => {
    const text = textReport([], [{ input: 'zod', reason: 'npm registry: no response after 150 ms' }], '0.17');
    expect(text).toBe(
      [
        'Could not check 1 package(s):',
        '  x zod: npm registry: no response after 150 ms',
        '',
        '0 checked, 1 failed in 0.17s',
      ].join('\n'),
    );
  });

  it('lists vulnerabilities after the table', () => {
    const vulnerable = {
      ...report('lodash', 10, 100),
      vulnerabilities: [{ id: 'GHSA-1', summary: 'bad' }, { id: 'GHSA-2', summary: null }],
    };
    const text = textReport([vulnerable], [], '1.00');
    expect(text).toContain('! lodash@1.0.0 has known vulnerabilities:\n  - GHSA-1: bad\n  - GHSA-2');
    expect(text.endsWith('\n\n1 checked, 0 failed in 1.00s')).toBe(true);
  });

  it('warns about deprecated versions', () => {
    const old = { ...report('request', 10, 100), deprecated: 'request has been deprecated' };
    expect(textReport([old], [], '1.00')).toContain(
      '! request@1.0.0 is deprecated: request has been deprecated',
    );
  });
});
