// Day 5 (A2.8): a timer that keeps running after its "widget" is removed.
//   node --expose-gc --import tsx practice/day5-dsa/interval-leak.ts
//
// A widget polls every 100 ms and keeps its last 1,000 readings. Then the page
// it lives on is removed. Without cleanup the interval stays alive. Its callback
// closes over `readings`, so that buffer can never be garbage-collected.

import { EventEmitter } from 'node:events';

const bus = new EventEmitter(); // stands in for window / a shared store
bus.setMaxListeners(0); // by default Node warns after 10 listeners, which is itself a leak hint

// only so this script can stop the leaked timers at the end and exit;
// a real page has no such list, which is exactly why the leak sticks
const demoTeardown: NodeJS.Timeout[] = [];

interface Widget {
  destroy(): void;
}

function createWidget(id: number, cleanUp: boolean): Widget {
  const readings: number[] = Array.from({ length: 1000 }, () => 0); // ~8 KB each
  const tick = () => {
    readings.push(Math.random());
    readings.shift();
  };
  const onResize = () => readings.fill(id);

  const timer = setInterval(tick, 100);
  bus.on('resize', onResize);
  demoTeardown.push(timer);

  return {
    destroy() {
      if (!cleanUp) return; // the bug: removed from the page, but nothing was stopped
      clearInterval(timer);
      bus.off('resize', onResize);
    },
  };
}

const gc = (globalThis as { gc?: () => void }).gc;

function report(label: string): void {
  gc?.();
  const timers = process.getActiveResourcesInfo().filter((r) => r === 'Timeout').length;
  const heapMb = (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(1);
  const listeners = bus.listenerCount('resize');
  console.log(
    `${label.padEnd(26)} timers: ${String(timers).padStart(4)}  listeners: ${String(listeners).padStart(4)}  heap: ${heapMb.padStart(5)} MB`,
  );
}

async function run(cleanUp: boolean): Promise<void> {
  console.log(cleanUp ? '\nwith clearInterval + bus.off():' : 'without cleanup:');
  report('  start');
  for (let page = 1; page <= 3; page++) {
    // open a page with 500 widgets, wait a bit, then navigate away
    const widgets = Array.from({ length: 500 }, (_, i) => createWidget(i, cleanUp));
    await new Promise((resolve) => setTimeout(resolve, 300));
    for (const w of widgets) w.destroy();
    widgets.length = 0; // we drop our references, but the timers still hold theirs
    report(`  after page ${page} removed`);
  }
}

if (!gc) console.log('(run with --expose-gc for steadier heap numbers)\n');

await run(false);
for (const t of demoTeardown.splice(0)) clearInterval(t);
bus.removeAllListeners();

await run(true);
demoTeardown.length = 0;
