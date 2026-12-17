import { HttpError, NetworkError, TimeoutError } from './errors.js';

export interface FetchJsonOptions {
  timeoutMs: number;
  init?: RequestInit;
}

/**
 * fetch + timeout + clear errors. Returns `unknown` on purpose: data from
 * another server is not trusted until a Zod schema has checked it.
 */
export async function fetchJson(
  url: string,
  { timeoutMs, init = {} }: FetchJsonOptions,
): Promise<unknown> {
  // AbortSignal.timeout aborts the request (and reading the body) after timeoutMs
  const signal = AbortSignal.timeout(timeoutMs);
  let res: Response;
  try {
    res = await fetch(url, { ...init, signal });
  } catch (error) {
    throw toRequestError(error, url, timeoutMs);
  }

  if (!res.ok) {
    throw new HttpError(res.status, url, res.statusText);
  }

  try {
    const data: unknown = await res.json();
    return data;
  } catch (error) {
    if (isAbort(error)) throw new TimeoutError(url, timeoutMs);
    throw new HttpError(res.status, url, 'body is not valid JSON');
  }
}

function toRequestError(error: unknown, url: string, timeoutMs: number): Error {
  if (isAbort(error)) return new TimeoutError(url, timeoutMs);
  return new NetworkError(url, error);
}

function isAbort(error: unknown): boolean {
  return (
    error instanceof DOMException &&
    (error.name === 'TimeoutError' || error.name === 'AbortError')
  );
}
