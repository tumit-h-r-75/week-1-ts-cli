import { setTimeout as sleep } from 'node:timers/promises';
import { HttpError, NetworkError, TimeoutError } from './errors.js';

export interface FetchJsonOptions {
  timeoutMs: number;
  init?: RequestInit;
  /** extra attempts after a 5xx answer or a network error (default 0) */
  retries?: number;
  /** wait before the first retry; doubles on each further retry (default 300) */
  retryDelayMs?: number;
}

/**
 * fetch + timeout + clear errors. Returns `unknown` on purpose: data from
 * another server is not trusted until a Zod schema has checked it.
 *
 * Only failures that may pass on their own are retried: 5xx and network errors.
 * A 4xx won't change by asking again, and a timeout already used the time the
 * user allowed, so those fail straight away.
 */
export async function fetchJson(
  url: string,
  { retries = 0, retryDelayMs = 300, ...options }: FetchJsonOptions,
): Promise<unknown> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fetchOnce(url, options);
    } catch (error) {
      if (attempt >= retries || !isRetryable(error)) throw error;
      await sleep(retryDelayMs * 2 ** attempt);
    }
  }
}

async function fetchOnce(
  url: string,
  { timeoutMs, init = {} }: Pick<FetchJsonOptions, 'timeoutMs' | 'init'>,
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

function isRetryable(error: unknown): boolean {
  return error instanceof NetworkError || (error instanceof HttpError && error.status >= 500);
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
