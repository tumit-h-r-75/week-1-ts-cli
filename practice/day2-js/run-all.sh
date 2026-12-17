#!/usr/bin/env bash
# runs every example and prints its output (saved to output.txt)
cd "$(dirname "$0")"
for f in 0*.js 10-*.js orders-report.js; do
  echo "=== $f"
  node "$f"
  echo
done
