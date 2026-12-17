import { z } from 'zod';
import { DataShapeError } from './errors.js';

// One schema gives both the runtime check and the TypeScript type (z.infer),
// so the two can't drift apart.

/** https://registry.npmjs.org/<name>/<version|latest> */
export const RegistryVersion = z.object({
  name: z.string(),
  version: z.string(),
  description: z.string().optional(),
  /** only present when this version is deprecated: the author's message */
  deprecated: z.string().optional(),
  license: z.union([z.string(), z.object({ type: z.string() })]).optional(),
  dependencies: z.record(z.string(), z.string()).optional(),
  dist: z.object({
    unpackedSize: z.number().int().nonnegative().optional(),
    fileCount: z.number().int().nonnegative().optional(),
  }),
});
export type RegistryVersion = z.infer<typeof RegistryVersion>;

/** https://api.npmjs.org/downloads/point/last-week/<name> */
export const WeeklyDownloads = z.object({
  package: z.string(),
  downloads: z.number().int().nonnegative(),
  start: z.string(),
  end: z.string(),
});
export type WeeklyDownloads = z.infer<typeof WeeklyDownloads>;

/** POST https://api.osv.dev/v1/query (known vulnerabilities). `{}` when there are none. */
export const OsvResponse = z.object({
  vulns: z
    .array(
      z.object({
        id: z.string(),
        summary: z.string().optional(),
      }),
    )
    .optional(),
});
export type OsvResponse = z.infer<typeof OsvResponse>;

/** safeParse + a readable error instead of a crash somewhere later. */
export function parseWith<T>(
  schema: z.ZodType<T>,
  data: unknown,
  source: string,
): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new DataShapeError(source, z.prettifyError(result.error));
  }
  return result.data;
}
