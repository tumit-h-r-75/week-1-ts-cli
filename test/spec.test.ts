import { describe, expect, it } from 'vitest';
import { parseSpec } from '../src/spec.js';

describe('parseSpec', () => {
  it('reads plain, versioned and scoped names', () => {
    expect(parseSpec('zod')).toEqual({ ok: true, value: { name: 'zod' } });
    expect(parseSpec('zod@3.23.8')).toEqual({
      ok: true,
      value: { name: 'zod', version: '3.23.8' },
    });
    expect(parseSpec('@nestjs/core')).toEqual({ ok: true, value: { name: '@nestjs/core' } });
    expect(parseSpec('@nestjs/core@11.0.1')).toEqual({
      ok: true,
      value: { name: '@nestjs/core', version: '11.0.1' },
    });
  });

  it('rejects bad names and loose versions', () => {
    expect(parseSpec('Bad Name').ok).toBe(false);
    expect(parseSpec('zod@^3').ok).toBe(false);
    expect(parseSpec('zod@').ok).toBe(false);
  });
});
