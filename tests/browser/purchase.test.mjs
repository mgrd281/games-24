/** Der Weg vom Produkt in den Warenkorb, einschließlich der Fälle, in denen etwas schiefgeht. */
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { setup, cartItems, fillCart, PHONE, DESKTOP } from './browser.mjs';

let t;
before(async () => (t = await setup()));
after(() => t.close());

const GAME = '/products/grand-game-vi';
const addButton = (page) => page.locator('.product-form-buttons button[name=add]:visible').first();
const choose = (page, value) => page.locator('variant-picker label', { hasText: value }).first().click();
const price = (page) => page.locator('main product-price').first().innerText();
const inCart = (page, n) =>
  page.waitForFunction(async (x) => (await (await fetch('/cart.json')).json()).item_count === x, n);
const quantities = async (page) => (await cartItems(page)).map((i) => i.quantity);

for (const [name, viewport] of Object.entries({ Handy: PHONE, Desktop: DESKTOP })) {
  test(`${name}: gewählte Plattform landet mit richtigem Preis im Warenkorb`, async () => {
    const { page, errors } = await t.open(GAME, viewport);
    assert.match(await price(page), /69,99/);
    await choose(page, 'Xbox');
    await page.waitForFunction(() => document.querySelector('main product-price')?.innerText.includes('64,99'));
    assert.match(page.url(), /variant=\d+/);
    await addButton(page).click();
    await inCart(page, 1);
    const [item] = await cartItems(page);
    assert.match(item.title, /Xbox Series X\|S$/);
    assert.deepEqual(errors, []);
  });
}

test('Doppelklick legt den Artikel nur einmal in den Warenkorb', async () => {
  const { page } = await t.open(GAME);
  await page.route('**/cart/add*', async (route) => {
    await new Promise((r) => setTimeout(r, 300));
    await route.continue();
  });
  await addButton(page).dblclick();
  await inCart(page, 1);
  await page.waitForTimeout(500);
  assert.deepEqual(await quantities(page), [1]);
});

test('Serverfehler beim Hinzufügen wird gemeldet und lässt den Knopf nutzbar', async () => {
  const { page } = await t.open(GAME);
  await page.route('**/cart/add*', (route) => route.fulfill({ status: 500, body: 'x' }));
  await addButton(page).click();
  await page.waitForFunction(() =>
    [...document.querySelectorAll('main [aria-live], main [role=alert], main [role=status]')].some((e) =>
      /nicht|fehler|erneut/i.test(e.textContent)
    )
  );
  assert.equal(await addButton(page).isEnabled(), true);
  assert.deepEqual(await quantities(page), []);
});

test('ausverkauftes Produkt lässt sich nicht kaufen', async () => {
  const { page } = await t.open('/products/zelda-aequivalent');
  assert.equal(await page.locator('main button[name=add]:visible:enabled').count(), 0);
  assert.match(await page.locator('main').innerText(), /nicht vorrätig/i);
});

test('Menge ändern und Artikel entfernen aktualisiert Warenkorb und Summe', async () => {
  const { page, errors } = await t.open(GAME);
  await fillCart(page, 'grand-game-vi', [
    [0, 1],
    [1, 1],
  ]);
  await page.goto('/cart');
  await page.waitForFunction(() => !!customElements.get('cart-items-component'));
  const main = page.locator('main');
  await main.locator('cart-items-component button[name=plus]:visible').first().click();
  await inCart(page, 3);
  await page.waitForFunction(() => /199,97|204,97/.test(document.querySelector('main').innerText));
  await main.locator('button[class*=remove]:visible').first().click();
  await page.waitForFunction(async () => (await (await fetch('/cart.json')).json()).items.length === 1);
  assert.deepEqual(errors, []);
});
