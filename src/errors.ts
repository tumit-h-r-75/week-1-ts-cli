import { STATUS_CODES } from 'node:http';

/** The server answered, but not with 2xx. */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly url: string,
    statusText: string,
  ) {
    // HTTP/2 responses have an empty statusText, so fall back to the standard phrase
    super(`${status} ${statusText || STATUS_CODES[status] || ''}`.trim());
    this.name = 'HttpError';
  }
}

/** No answer in time; the request was aborted. */
export class TimeoutError extends Error {
  constructor(
    readonly url: string,
    readonly timeoutMs: number,
  ) {
    super(`no response after ${timeoutMs} ms`);
    this.name = 'TimeoutError';
  }
}

/** DNS failure, connection refused, offline... */
export class NetworkError extends Error {
  constructor(
    readonly url: string,
    cause: unknown,
  ) {
    super(`network error (${cause instanceof Error ? cause.message : String(cause)})`, {
      cause,
    });
    this.name = 'NetworkError';
  }
}

/** The JSON came back, but not in the shape we expect. */
export class DataShapeError extends Error {
  constructor(
    readonly source: string,
    details: string,
  ) {
    super(`unexpected data from ${source}:\n${details}`);
    this.name = 'DataShapeError';
  }
}
