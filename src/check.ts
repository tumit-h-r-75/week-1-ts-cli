import { fetchJson } from './http.js';
import {
  OsvResponse,
  parseWith,
  RegistryVersion,
  WeeklyDownloads,
} from './schemas.js';
import type { PackageSpec } from './spec.js';
import type { z } from 'zod';

const REGISTRY = 'https://registry.npmjs.org';
const DOWNLOADS = 'https://api.npmjs.org/downloads/point/last-week';
const OSV = 'https://api.osv.dev/v1/query';

export interface CheckOptions {
  timeoutMs: number;
}

export interface PackageReport {
  name: string;
  version: string;
  license: string;
  weeklyDownloads: number;
  unpackedSize: number | null;
  dependencies: number;
  /** the deprecation message, or null when the version is not deprecated */
  deprecated: string | null;
  vulnerabilities: { id: string; summary: string | null }[];
}

export interface Failure {
  input: string;
  reason: string;
}

async function getJson<T>(
  url: string,
  schema: z.ZodType<T>,
  source: string,
  opts: CheckOptions,
  init?: RequestInit,
): Promise<T> {
  try {
    const data = await fetchJson(url, {
      timeoutMs: opts.timeoutMs,
      // one more try on 5xx / network errors; all three calls only read data,
      // so asking twice is safe (the OSV POST is a query, it changes nothing)
      retries: 1,
      ...(init && { init }),
    });
    return parseWith(schema, data, source);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    // DataShapeError already names the source
    throw new Error(message.startsWith('unexpected data') ? message : `${source}: ${message}`, {
      cause: error,
    });
  }
}

/** "@nestjs/core" -> "@nestjs%2fcore" for the registry URL */
const registryName = (name: string) => name.replace('/', '%2f');

export async function checkPackage(
  spec: PackageSpec,
  opts: CheckOptions,
): Promise<PackageReport> {
  // These two don't depend on each other, so they run at the same time.
  // If either fails, Promise.all fails and so does this package.
  const [meta, downloads] = await Promise.all([
    getJson(
      `${REGISTRY}/${registryName(spec.name)}/${spec.version ?? 'latest'}`,
      RegistryVersion,
      'npm registry',
      opts,
    ),
    getJson(`${DOWNLOADS}/${spec.name}`, WeeklyDownloads, 'npm downloads', opts),
  ]);

  // OSV needs the exact version, which we only know after the registry answered
  const osv = await getJson(OSV, OsvResponse, 'OSV', opts, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      package: { name: meta.name, ecosystem: 'npm' },
      version: meta.version,
    }),
  });

  return {
    name: meta.name,
    version: meta.version,
    license: licenseOf(meta),
    weeklyDownloads: downloads.downloads,
    unpackedSize: meta.dist.unpackedSize ?? null,
    dependencies: Object.keys(meta.dependencies ?? {}).length,
    deprecated: meta.deprecated ?? null,
    vulnerabilities: (osv.vulns ?? []).map((v) => ({
      id: v.id,
      summary: v.summary ?? null,
    })),
  };
}

function licenseOf(meta: RegistryVersion): string {
  if (!meta.license) return 'none';
  return typeof meta.license === 'string' ? meta.license : meta.license.type;
}

/**
 * Checks every package at the same time. allSettled (not all) because one
 * bad package name should not hide the results of the others.
 */
export async function checkAll(
  inputs: { input: string; spec: PackageSpec }[],
  opts: CheckOptions,
): Promise<{ reports: PackageReport[]; failures: Failure[] }> {
  const settled = await Promise.allSettled(
    inputs.map(({ spec }) => checkPackage(spec, opts)),
  );

  const reports: PackageReport[] = [];
  const failures: Failure[] = [];
  settled.forEach((result, i) => {
    const input = inputs[i]?.input ?? '?';
    if (result.status === 'fulfilled') {
      reports.push(result.value);
    } else {
      const reason: unknown = result.reason;
      failures.push({
        input,
        reason: reason instanceof Error ? reason.message : String(reason),
      });
    }
  });
  return { reports, failures };
}
