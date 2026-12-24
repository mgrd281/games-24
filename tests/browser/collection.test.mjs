import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { setup, PHONE, DESKTOP } from './browser.mjs';

let t;
before(async () => (t = await setup()));
after(() => t.close());

const state = (page) =>
  page.evaluate(() => ({
    query: location.search,
    cards: document.querySelectorAll('main product-card').length,
    // Alle Felder aller Filterformulare: Kontrollkästchen, Preis und Sortierung.
    fields: [...document.querySelectorAll('main facets-form-component form')].flatMap((f) =>
      [...new FormData(f)].filter(([, value]) => value !== '').map((entry) => entry.join('='))
    ),
  }));
const cardsBecome = (page, n) =>
  page.waitForFunction((x) => document.querySelectorAll('main product-card').length === x, n);
const toggleVendor = (page, vendor) => page.locator(`main label:has-text("${vendor}"):visible`).first().click();

for (const [name, viewport] of Object.entries({ Handy: PHONE, Desktop: DESKTOP })) {
  test(`${name}: Zurück und Vor nach dem Filtern stellen Liste, Adresse und Auswahl wieder her`, async () => {
    const { page, errors } = await t.open('/collections/ps5', viewport);
    const start = await state(page);
    assert.ok(!start.fields.some((f) => f.startsWith('filter.')), start.fields.join());

    if (viewport === PHONE) await page.locator('button:has-text("Filter"):visible').first().click();
    await toggleVendor(page, 'Sony');
    await page.waitForFunction((n) => document.querySelectorAll('main product-card').length < n, start.cards);
    const filtered = await state(page);
    assert.match(filtered.query, /filter\.p\.vendor=Sony/);
    assert.ok(filtered.fields.includes('filter.p.vendor=Sony'));

    await page.goBack();
    await cardsBecome(page, start.cards);
    assert.deepEqual(await state(page), start, 'Zurück');

    await page.goForward();
    await cardsBecome(page, filtered.cards);
    assert.deepEqual(await state(page), filtered, 'Vor');
    assert.deepEqual(errors, []);
  });
}

test('Zurück nach dem Nachladen weiterer Produkte rendert die Liste nicht neu', async () => {
  const { page, errors } = await t.open('/collections/all');
  const first = (await state(page)).cards;
  await page.mouse.move(640, 500);
  for (let i = 0; i < 40 && !page.url().includes('page=2'); i++) {
    await page.mouse.wheel(0, 900);
    await page.waitForTimeout(100);
  }
  assert.match(page.url(), /page=2/);
  const loaded = (await state(page)).cards;
  assert.ok(loaded > first, `${first} → ${loaded}`);
  let sectionRequests = 0;
  page.on('request', (r) => /section_id=/.test(r.url()) && sectionRequests++);
  await page.goBack();
  await page.waitForFunction(() => !location.search.includes('page=2'));
  await page.waitForTimeout(300);
  assert.equal((await state(page)).cards, loaded, 'Zurück');
  await page.goForward();
  await page.waitForFunction(() => location.search.includes('page=2'));
  await page.waitForTimeout(300);
  assert.equal((await state(page)).cards, loaded, 'Vor');
  assert.equal(sectionRequests, 0);
  assert.deepEqual(errors, []);
});

test('Zurück stellt Preisfilter und Sortierung wieder her', async () => {
  const { page } = await t.open('/collections/ps5');
  const start = await state(page);
  await page.evaluate(() => {
    const form = document.querySelector('main facets-form-component');
    form.updateFiltersByURL('/collections/ps5?filter.v.price.gte=60&sort_by=price-descending');
  });
  await page.waitForFunction((n) => document.querySelectorAll('main product-card').length < n, start.cards);
  assert.notDeepEqual((await state(page)).fields, start.fields);
  await page.goBack();
  await cardsBecome(page, start.cards);
  assert.deepEqual(await state(page), start);
});
