#!/usr/bin/env node
import { parseCli, USAGE } from './args.js';
import { checkAll } from './check.js';
import { reportTable, sortReports } from './format.js';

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
    if (sorted.length > 0) console.log(reportTable(sorted));

    const withVulns = sorted.filter((r) => r.vulnerabilities.length > 0);
    for (const r of withVulns) {
      console.log(`\n! ${r.name}@${r.version} has known vulnerabilities:`);
      for (const v of r.vulnerabilities) {
        console.log(`  - ${v.id}${v.summary ? `: ${v.summary}` : ''}`);
      }
    }

    if (failures.length > 0) {
      console.log(`\nCould not check ${failures.length} package(s):`);
      for (const f of failures) console.log(`  x ${f.input}: ${f.reason}`);
    }
    console.log(`\n${sorted.length} checked, ${failures.length} failed in ${seconds}s`);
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
