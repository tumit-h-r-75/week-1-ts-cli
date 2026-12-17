import { parseArgs } from 'node:util';
import { z } from 'zod';
import { SORT_KEYS, type SortKey } from './format.js';
import { err, ok, type Result } from './result.js';
import { parseSpec, type PackageSpec } from './spec.js';

export interface CliOptions {
  packages: { input: string; spec: PackageSpec }[];
  timeoutMs: number;
  sort: SortKey;
  json: boolean;
  help: boolean;
}

export const USAGE = `Usage: pkgcheck <package[@version]>... [options]

Compare npm packages: latest version, weekly downloads, size,
dependencies, license and known vulnerabilities (OSV).

Options:
  --timeout <ms>   give up on a request after this many ms (default 5000)
  --sort <key>     downloads | size | deps | vulns | name (default downloads)
  --json           print JSON instead of a table
  -h, --help       show this help

Examples:
  pkgcheck zod yup joi valibot
  pkgcheck express fastify koa --sort size
  pkgcheck lodash@4.17.20 --timeout 3000`;

// flags arrive as strings, Zod turns them into checked values
const Flags = z.object({
  timeout: z.coerce
    .number({ error: '--timeout must be a number' })
    .int('--timeout must be a whole number')
    .min(100, '--timeout must be at least 100 ms')
    .max(60_000, '--timeout must be at most 60000 ms')
    .default(5000),
  sort: z.enum(SORT_KEYS, { error: `--sort must be one of: ${SORT_KEYS.join(', ')}` }).default('downloads'),
  json: z.boolean().default(false),
  help: z.boolean().default(false),
});

export function parseCli(argv: string[]): Result<CliOptions> {
  let parsed;
  try {
    parsed = parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        timeout: { type: 'string' },
        sort: { type: 'string' },
        json: { type: 'boolean' },
        help: { type: 'boolean', short: 'h' },
      },
    });
  } catch (error) {
    return err(error instanceof Error ? error.message : String(error));
  }

  const flags = Flags.safeParse(parsed.values);
  if (!flags.success) {
    return err(flags.error.issues.map((i) => i.message).join('\n'));
  }
  if (flags.data.help) {
    return ok({ packages: [], timeoutMs: 0, sort: 'downloads', json: false, help: true });
  }

  if (parsed.positionals.length === 0) return err('give at least one package name');
  if (parsed.positionals.length > 20) return err('at most 20 packages at a time');

  const packages: CliOptions['packages'] = [];
  const unique = [...new Set(parsed.positionals)];
  for (const input of unique) {
    const spec = parseSpec(input);
    if (!spec.ok) return err(spec.error);
    packages.push({ input, spec: spec.value });
  }

  return ok({
    packages,
    timeoutMs: flags.data.timeout,
    sort: flags.data.sort,
    json: flags.data.json,
    help: false,
  });
}
