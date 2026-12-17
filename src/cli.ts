#!/usr/bin/env node
import { parseCli, USAGE } from './args.js';
import { checkAll } from './check.js';
import { sortReports, textReport } from './format.js';

async function main(): Promise<number> {
  const options = parseCli(process.argv.slice(2));
  if (!options.ok) {
    console.error(`Error: ${options.error}\n\n${USAGE}`);
    return 2;
  }
  if (options.value.help) {
    console.log(USAGE);
    return 0;
  }

  const { packages, timeoutMs, sort, json } = options.value;
  const started = performance.now();
  const { reports, failures } = await checkAll(packages, { timeoutMs });
  const sorted = sortReports(reports, sort);
  const seconds = ((performance.now() - started) / 1000).toFixed(2);

  if (json) {
    console.log(JSON.stringify({ reports: sorted, failures }, null, 2));
  } else {
    console.log(textReport(sorted, failures, seconds));
  }

  return failures.length > 0 ? 1 : 0;
}

main().then(
  (code) => {
    process.exitCode = code;
  },
  (error: unknown) => {
    console.error('Unexpected error:', error);
    process.exitCode = 1;
  },
);
