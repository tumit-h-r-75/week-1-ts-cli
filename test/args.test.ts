import { describe, expect, it } from 'vitest';
import { parseCli } from '../src/args.js';

describe('parseCli', () => {
  it('uses defaults and removes duplicate packages', () => {
    const r = parseCli(['zod', 'yup', 'zod']);
    expect(r.ok && r.value).toMatchObject({
      timeoutMs: 5000,
      sort: 'downloads',
      json: false,
      packages: [{ input: 'zod' }, { input: 'yup' }],
    });
  });

  it('turns --timeout into a number', () => {
    const r = parseCli(['zod', '--timeout', '2500', '--sort', 'size', '--json']);
    expect(r.ok && r.value).toMatchObject({ timeoutMs: 2500, sort: 'size', json: true });
  });

  it('explains what is wrong', () => {
    expect(parseCli([])).toEqual({ ok: false, error: 'give at least one package name' });
    expect(parseCli(['zod', '--timeout', 'abc'])).toEqual({
      ok: false,
      error: '--timeout must be a number',
    });
    expect(parseCli(['zod', '--sort', 'stars'])).toEqual({
      ok: false,
      error: '--sort must be one of: downloads, size, deps, vulns, name',
    });
    expect(parseCli(['zod', '--colour']).ok).toBe(false);
  });
});
