import { describe, expect, it } from 'vitest';
import type { PackageReport } from '../src/check.js';
import { formatBytes, formatNumber, renderTable, sortReports } from '../src/format.js';

const report = (name: string, downloads: number, size: number | null): PackageReport => ({
  name,
  version: '1.0.0',
  license: 'MIT',
  weeklyDownloads: downloads,
  unpackedSize: size,
  dependencies: 0,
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
