/** Gemeinsamer Aufbau für Browsertests: eigene Theme-Simulation, eigener Browser, Fehlerprotokoll. */
import { chromium } from 'playwright';
import { startServer } from '../../tools/theme-sim/server.mjs';

export const PHONE = { width: 390, height: 844 };
export const DESKTOP = { width: 1280, height: 900 };

export async function setup() {
  const sim = await startServer();
  const browser = await chromium.launch();
  /** Öffnet eine Seite in einem frischen Kontext. `errors` sammelt Konsolen-, Skript- und Netzwerkfehler. */
  const open = async (url, viewport = DESKTOP) => {
    const phone = viewport.width < 600;
    const context = await browser.newContext({
      baseURL: sim.url,
      viewport,
      locale: 'de-DE',
      reducedMotion: 'reduce',
      hasTouch: phone,
      isMobile: phone,
    });
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(`Skript: ${e.message}`));
    page.on('console', (m) => m.type() === 'error' && errors.push(`Konsole: ${m.text()}`));
    page.on('response', (r) => r.status() >= 400 && errors.push(`Netzwerk: ${r.status()} ${r.url()}`));
    await page.goto(url);
    // Erst nach der Registrierung der Webkomponenten reagieren Knöpfe und Filter.
    await page.waitForFunction(
      () => document.readyState === 'complete' && !!customElements.get('add-to-cart-component')
    );
    return { page, context, errors };
  };
  const close = async () => {
    await browser.close();
    await sim.close();
  };
  return { sim, open, close };
}

export const cartItems = (page) =>
  page.evaluate(async () => {
    const cart = await (await fetch('/cart.json')).json();
    return cart.items.map((i) => ({ title: i.title, quantity: i.quantity }));
  });

/** Legt Varianten eines Produkts ohne Oberfläche in den Warenkorb. */
export const fillCart = (page, handle, lines) =>
  page.evaluate(
    async ([h, l]) => {
      const product = await (await fetch(`/products/${h}.js`)).json();
      for (const [index, quantity] of l)
        await fetch('/cart/add.js', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ id: product.variants[index].id, quantity }),
        });
    },
    [handle, lines]
  );
