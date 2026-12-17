/**
 * Success or failure as a value. `ok` tells TypeScript which one it is:
 * after `if (r.ok)` it knows `r.value` exists, otherwise `r.error`.
 */
export type Result<T, E = string> =
  | { ok: true; value: T }
  | { ok: false; error: E };

export const ok = <T>(value: T): Result<T, never> => ({ ok: true, value });
export const err = <E>(error: E): Result<never, E> => ({ ok: false, error });
