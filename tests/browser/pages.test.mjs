/** Layout und Barrierefreiheit aller Seitenarten auf vier Breiten. */
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { setup, fillCart } from './browser.mjs';

const KNOWN_FILE = path.join(import.meta.dirname, 'a11y-known.json');
const known = fs.existsSync(KNOWN_FILE) ? JSON.parse(fs.readFileSync(KNOWN_FILE, 'utf8')) : {};
const axe = fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const PAGES = [
  '/',
  '/products/grand-game-vi',
  '/products/legendenliga-27',
  '/products/zelda-aequivalent',
  '/collections/ps5',
  '/collections/marke-rockstar-games',
  '/cart',
  '/search?q=spiel',
  '/pages/kontakt',
  '/password',
  '/gibtsnicht',
];
const WIDTHS = [
  [320, 640],
  [390, 844],
  [768, 1024],
  [1440, 900],
];

let t;
before(async () => (t = await setup()));
after(() => t.close());

const overflow = () => {
  const width = document.documentElement.clientWidth;
  const wrapper = document.querySelector('.page-wrapper');
  return Math.max(document.documentElement.scrollWidth, wrapper?.scrollWidth ?? 0) - width;
};

test(
  'Seiten passen auf jede Breite und verschlechtern die Barrierefreiheit nicht',
  { concurrency: 3 },
  async (suite) => {
    const found = {};
    await Promise.all(
      PAGES.map((url) =>
        suite.test(url, async () => {
          const { page, errors } = await t.open(url, { width: WIDTHS[1][0], height: WIDTHS[1][1] });
          if (url === '/cart') {
            await fillCart(page, 'grand-game-vi', [[0, 2]]);
            await page.reload();
          }
          for (const [width, height] of WIDTHS) {
            await page.setViewportSize({ width, height });
            await page.waitForTimeout(150);
            const extra = await page.evaluate(overflow);
            assert.ok(extra <= 1, `${width} px: Seite ist ${extra} px zu breit`);
            if (width !== 390 && width !== 1440) continue;
            await page.evaluate(axe);
            const violations = await page.evaluate(
              async (tags) =>
                (await window.axe.run(document, { runOnly: tags, resultTypes: ['violations'] })).violations.map(
                  (v) => ({
                    id: v.id,
                    nodes: v.nodes.map((n) => n.target.join(' ')),
                  })
                ),
              TAGS
            );
            for (const v of violations) {
              const key = `${url} ${width} ${v.id}`;
              found[key] = v.nodes.length;
              if (process.env.UPDATE_A11Y) continue;
              assert.ok(v.nodes.length <= (known[key] ?? 0), `Neu: ${key}\n${v.nodes.slice(0, 5).join('\n')}`);
            }
          }
          const own404 = (e) => url === '/gibtsnicht' && /404/.test(e);
          assert.deepEqual([...new Set(errors.filter((e) => !own404(e)))], []);
        })
      )
    );
    if (process.env.UPDATE_A11Y)
      fs.writeFileSync(KNOWN_FILE, JSON.stringify(Object.fromEntries(Object.entries(found).sort()), null, 2) + '\n');
  }
);
