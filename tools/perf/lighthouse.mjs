/**
 * Laborwerte der lokalen Theme-Simulation, Median aus drei mobilen Läufen je Seite.
 *
 *   npm run perf
 *   npm run perf -- --page /collections/ps5 --runs 1
 *   npm run perf -- --url https://vorschau.example
 *
 * Das sind Vergleichswerte für vorher und nachher auf demselben Rechner. Sie ersetzen weder eine Messung der
 * Shopify-Vorschau noch echte Nutzerdaten. INP gibt es nur aus echten Nutzerdaten, TBT ist der Ersatzwert im Labor.
 */
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright';
import lighthouse from 'lighthouse';
import { startServer } from '../theme-sim/server.mjs';
import { ROOT } from '../theme-sim/engine.mjs';

const { values } = parseArgs({
  options: {
    runs: { type: 'string', default: '3' },
    url: { type: 'string' },
    page: { type: 'string', multiple: true, default: ['/', '/products/grand-game-vi', '/collections/ps5'] },
  },
});
const median = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];

const sim = values.url ? null : await startServer({ compress: true });
const base = values.url ?? sim.url;
const port = 9300 + Math.floor(Math.random() * 500);
const browser = await chromium.launch({ args: [`--remote-debugging-port=${port}`] });
const report = { date: new Date().toISOString(), source: values.url ? 'URL' : 'lokale Theme-Simulation', pages: {} };
try {
  for (const page of values.url ? [''] : values.page) {
    const runs = [];
    for (let i = 0; i < Number(values.runs); i++) {
      const { lhr } = await lighthouse(base + page, {
        port,
        output: 'json',
        logLevel: 'error',
        onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'],
      });
      if (lhr.runtimeError) throw new Error(`${page}: ${lhr.runtimeError.message}`);
      const audit = (id) => lhr.audits[id].numericValue;
      runs.push({
        performance: Math.round(lhr.categories.performance.score * 100),
        accessibility: Math.round(lhr.categories.accessibility.score * 100),
        bestPractices: Math.round(lhr.categories['best-practices'].score * 100),
        seo: Math.round(lhr.categories.seo.score * 100),
        lcpMs: Math.round(audit('largest-contentful-paint')),
        cls: Number(audit('cumulative-layout-shift').toFixed(3)),
        tbtMs: Math.round(audit('total-blocking-time')),
        transferKb: Math.round(audit('total-byte-weight') / 1024),
      });
    }
    report.pages[page || base] = Object.fromEntries(
      Object.keys(runs[0]).map((key) => [key, median(runs.map((r) => r[key]))])
    );
  }
} finally {
  await browser.close();
  await sim?.close();
}
console.table(report.pages);
const file = path.join(ROOT, 'reports', `lighthouse-${report.date.replace(/[:.]/g, '-')}.json`);
fs.mkdirSync(path.dirname(file), { recursive: true });
fs.writeFileSync(file, JSON.stringify(report, null, 2));
console.log(path.relative(ROOT, file));
