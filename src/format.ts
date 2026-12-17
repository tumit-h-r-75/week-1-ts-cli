import type { Failure, PackageReport } from './check.js';

export const SORT_KEYS = ['downloads', 'size', 'deps', 'vulns', 'name'] as const;
export type SortKey = (typeof SORT_KEYS)[number];

const numberFormat = new Intl.NumberFormat('en-US');

export function formatNumber(n: number): string {
  return numberFormat.format(n);
}

export function formatBytes(bytes: number | null): string {
  if (bytes === null) return '-';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} kB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

/** Returns a new array; the input is not changed. */
export function sortReports(reports: readonly PackageReport[], key: SortKey): PackageReport[] {
  const by: Record<SortKey, (a: PackageReport, b: PackageReport) => number> = {
    downloads: (a, b) => b.weeklyDownloads - a.weeklyDownloads,
    size: (a, b) => (a.unpackedSize ?? Infinity) - (b.unpackedSize ?? Infinity),
    deps: (a, b) => a.dependencies - b.dependencies,
    vulns: (a, b) => a.vulnerabilities.length - b.vulnerabilities.length,
    name: (a, b) => a.name.localeCompare(b.name),
  };
  return [...reports].sort(by[key]);
}

type Align = 'left' | 'right';

/** Plain text table with aligned columns. */
export function renderTable(
  headers: string[],
  rows: string[][],
  align: Align[] = [],
): string {
  const widths = headers.map((h, col) =>
    Math.max(h.length, ...rows.map((r) => (r[col] ?? '').length)),
  );
  const line = (cells: string[]) =>
    cells
      .map((cell, col) => {
        const width = widths[col] ?? cell.length;
        return align[col] === 'right' ? cell.padStart(width) : cell.padEnd(width);
      })
      .join('  ')
      .trimEnd();

  return [line(headers), widths.map((w) => '-'.repeat(w)).join('  '), ...rows.map(line)].join(
    '\n',
  );
}

export function reportTable(reports: readonly PackageReport[]): string {
  return renderTable(
    ['Package', 'Version', 'Weekly downloads', 'Unpacked size', 'Deps', 'License', 'Known vulns'],
    reports.map((r) => [
      r.name,
      r.version,
      formatNumber(r.weeklyDownloads),
      formatBytes(r.unpackedSize),
      String(r.dependencies),
      r.license,
      r.vulnerabilities.length === 0 ? '0' : `${r.vulnerabilities.length} !`,
    ]),
    ['left', 'left', 'right', 'right', 'right', 'left', 'right'],
  );
}

/**
 * Everything the CLI prints in text mode. Sections are separated by one blank
 * line and empty sections are left out, so the output never starts with a gap.
 */
export function textReport(
  reports: readonly PackageReport[],
  failures: readonly Failure[],
  seconds: string,
): string {
  const sections: string[] = [];
  if (reports.length > 0) sections.push(reportTable(reports));

  for (const r of reports.filter((r) => r.vulnerabilities.length > 0)) {
    sections.push(
      [
        `! ${r.name}@${r.version} has known vulnerabilities:`,
        ...r.vulnerabilities.map((v) => `  - ${v.id}${v.summary ? `: ${v.summary}` : ''}`),
      ].join('\n'),
    );
  }

  for (const r of reports.filter((r) => r.deprecated !== null)) {
    sections.push(`! ${r.name}@${r.version} is deprecated: ${r.deprecated}`);
  }

  if (failures.length > 0) {
    sections.push(
      [
        `Could not check ${failures.length} package(s):`,
        ...failures.map((f) => `  x ${f.input}: ${f.reason}`),
      ].join('\n'),
    );
  }

  sections.push(`${reports.length} checked, ${failures.length} failed in ${seconds}s`);
  return sections.join('\n\n');
}
