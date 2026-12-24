/** Rendert jede Seitenart ohne Browser und prüft, was Suchmaschinen und Hilfstechnik zuerst sehen. */
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { startServer } from '../../tools/theme-sim/server.mjs';
import { ROOT, parseThemeJson } from '../../tools/theme-sim/engine.mjs';

let sim;
before(async () => (sim = await startServer()));
after(() => sim.close());

const PAGES = {
  '/': 200,
  '/products/grand-game-vi': 200,
  '/products/legendenliga-27': 200,
  '/products/zelda-aequivalent': 200,
  '/products/sternenreise-ps5': 200,
  '/collections': 200,
  '/collections/ps5': 200,
  '/collections/leer': 200,
  '/collections/marke-rockstar-games': 200,
  '/cart': 200,
  '/search?q=spiel': 200,
  '/pages/kontakt': 200,
  '/password': 200,
  '/gibtsnicht': 404,
};
const get = async (url) => {
  const res = await fetch(sim.url + url);
  return { status: res.status, html: await res.text() };
};
const jsonLd = (html) =>
  [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));

for (const [url, status] of Object.entries(PAGES)) {
  test(`${url} rendert vollständig`, async () => {
    const { status: got, html } = await get(url);
    assert.equal(got, status);
    assert.doesNotMatch(html, /Liquid error|Translation missing|<!-- ERR /);
    assert.match(html, /<html[^>]+lang="de"/);
    assert.match(html, /<title>\s*\S/);
    assert.doesNotThrow(() => jsonLd(html), 'JSON-LD muss lesbar sein');
  });
}

test('die Simulation meldet keine unbekannten Bausteine oder fehlenden Texte', async () => {
  await Promise.all(Object.keys(PAGES).map(get));
  assert.deepEqual(sim.problems(), []);
  assert.deepEqual(sim.missingTranslations(), []);
});

// Preise und Verfügbarkeit im Produktschema erzeugt Shopifys Filter `structured_data`. Die Simulation liefert dafür nur
// einen Platzhalter. Diese Angaben daher immer in einer Shopify-Vorschau prüfen.
test('Produktseite gibt genau ein Produktschema und einen Navigationspfad aus', async () => {
  const { html } = await get('/products/legendenliga-27');
  const types = jsonLd(html).map((x) => x['@type']);
  assert.equal(types.filter((t) => t === 'Product' || t === 'ProductGroup').length, 1, types.join());
  assert.equal(types.filter((t) => t === 'BreadcrumbList').length, 1, types.join());
});

test('JSON-Vorlagen verweisen nur auf vorhandene Sections und Blöcke', () => {
  const has = (dir, type) => fs.existsSync(path.join(ROOT, dir, `${type}.liquid`));
  const missing = [];
  const checkBlocks = (file, blocks) => {
    for (const block of Object.values(blocks ?? {})) {
      if (!block.type.startsWith('shopify://') && !has('blocks', block.type)) missing.push(`${file}: ${block.type}`);
      checkBlocks(file, block.blocks);
    }
  };
  for (const dir of ['templates', 'sections'])
    for (const name of fs.readdirSync(path.join(ROOT, dir)).filter((f) => f.endsWith('.json'))) {
      const file = `${dir}/${name}`;
      const json = parseThemeJson(fs.readFileSync(path.join(ROOT, file), 'utf8'));
      for (const section of Object.values(json.sections ?? {})) {
        if (!has('sections', section.type)) missing.push(`${file}: ${section.type}`);
        checkBlocks(file, section.blocks);
      }
    }
  assert.deepEqual(missing, []);
});

test('Produktkarten nennen die Plattform aus Option oder Tags', async () => {
  const { html } = await get('/collections/ps5');
  const cards = html.split('<product-card').slice(1);
  const platforms = (title) =>
    cards
      .find((card) => card.includes(`aria-label="${title}`))
      .match(/game-card-platforms">([^<]+)<\/p>/)?.[1]
      .replaceAll('\u00a0', ' ');
  assert.equal(platforms('Grand Game VI'), 'PS5 · Xbox Series X|S', 'Option');
  assert.equal(platforms('Kabelloses Headset'), 'PS5 · PC', 'Tags');
  assert.equal(platforms('Rennlegenden 5'), undefined, 'ohne Angabe');
});
