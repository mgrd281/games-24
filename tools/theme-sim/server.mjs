import http from 'node:http';
import zlib from 'node:zlib';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import * as E from './engine.mjs';
import { W, view, applyFilters, filters, imgInfo, all, main } from './world.mjs';
const require = createRequire(import.meta.url);
const S = E.globalSettings();
const carts = new Map();
const zc = new Map();
const EVENTS_URL = 'https://cdn.shopify.com/storefront/standard-events.js';
const EVENTS_FILE = path.join(E.ROOT, '.cache/standard-events.js');
/** Lädt Shopifys Ereignisskript einmal und legt es außerhalb der Versionsverwaltung ab. */
export async function standardEvents() {
  if (!fs.existsSync(EVENTS_FILE)) {
    const r = await fetch(EVENTS_URL);
    if (!r.ok) throw Error(`${EVENTS_URL} antwortet mit ${r.status}`);
    fs.mkdirSync(path.dirname(EVENTS_FILE), { recursive: true });
    fs.writeFileSync(EVENTS_FILE, await r.text());
  }
  return fs.readFileSync(EVENTS_FILE);
}
/** Steuerbare Fehler und Verzögerungen für Tests. */
export const ctl = { failAdd: 0, failSection: 0, delay: 0 };
const countries = [
  ['DE', 'Deutschland'],
  ['AT', 'Österreich'],
  ['CH', 'Schweiz'],
  ['FR', 'Frankreich'],
  ['ES', 'Spanien'],
  ['US', 'USA'],
].map(([iso_code, name]) => ({
  iso_code,
  name,
  currency: {
    iso_code: iso_code === 'CH' ? 'CHF' : iso_code === 'US' ? 'USD' : 'EUR',
    symbol: iso_code === 'CH' ? 'CHF' : iso_code === 'US' ? '$' : '€',
    name: 'Euro',
  },
  'popular?': false,
  continent: { name: 'Europa' },
  available_languages: [],
}));
const langs = [
  { iso_code: 'de', name: 'German', endonym_name: 'Deutsch', root_url: '/', primary: true },
  { iso_code: 'en', name: 'English', endonym_name: 'English', root_url: '/en', primary: false },
];
const line = (v, q, i) => {
  const p = v.product;
  return {
    index: i,
    key: `${v.id}:x`,
    id: v.id,
    variant_id: v.id,
    product_id: p.id,
    product: view(p, v.id),
    variant: v,
    quantity: q,
    title: p['has_only_default_variant'] ? p.title : `${p.title} - ${v.title}`,
    product_title: p.title,
    variant_title: p.has_only_default_variant ? null : v.title,
    price: v.price,
    original_price: v.price,
    final_price: v.price,
    line_price: v.price * q,
    original_line_price: v.price * q,
    final_line_price: v.price * q,
    discounted_price: v.price,
    unit_price: null,
    url: v.url,
    url_to_remove: `/cart/change?line=${i + 1}&quantity=0`,
    image: v.featured_media || p.featured_media,
    featured_image: { url: (v.featured_media || p.featured_media).src, alt: '' },
    vendor: p.vendor,
    requires_shipping: true,
    taxable: true,
    gift_card: false,
    properties: [],
    options_with_values: p.has_only_default_variant ? [] : p.options.map((n, k) => ({ name: n, value: v.options[k] })),
    line_level_discount_allocations: [],
    discounts: [],
    selling_plan_allocation: null,
    item_components: [],
    discount_allocations: [],
    line_level_total_discount: 0,
    total_discount: 0,
    instructions: { can_remove: true, can_update_quantity: true },
    error_message: null,
    parent_relationship: null,
  };
};
const getCart = (id) => {
  if (!carts.has(id)) carts.set(id, { lines: [], note: null, attributes: {} });
  return carts.get(id);
};
const cartDrop = (c) => {
  const items = c.lines.map((l, i) => line(l.v, l.q, i));
  const tot = items.reduce((a, i) => a + i.line_price, 0);
  return {
    items,
    item_count: items.reduce((a, i) => a + i.quantity, 0),
    total_price: tot,
    original_total_price: tot,
    items_subtotal_price: tot,
    total_discount: 0,
    'empty?': !items.length,
    note: c.note,
    attributes: c.attributes,
    currency: { iso_code: 'EUR', symbol: '€' },
    requires_shipping: true,
    taxes_included: true,
    duties_included: false,
    discount_applications: [],
    cart_level_discount_applications: [],
    discount_codes: [],
    total_weight: 0,
    checkout_charge_amount: tot,
  };
};
const safe = (o) =>
  JSON.parse(
    JSON.stringify(o, (k, v) =>
      ['variants', 'variant', 'product', 'preview_image', 'metafields', '__hue'].includes(k) && typeof v === 'object'
        ? undefined
        : v
    )
  );
const cartJson = (c) => {
  const d = cartDrop(c);
  return {
    ...d,
    currency: 'EUR',
    token: 't',
    items: d.items.map(({ product, variant, ...i }) =>
      safe({ ...i, handle: product.handle, featured_image: i.featured_image, image: i.image.src, properties: {} })
    ),
  };
};
const types = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
  '.ts': 'text/plain',
  '.json': 'application/json',
  '.txt': 'text/plain',
};
function globals(u, cart, type, name, extra = {}) {
  const q = u.searchParams;
  const countryIso = cart.country || 'DE';
  const c = countries.find((x) => x.iso_code === countryIso) || countries[0];
  const lang = cart.lang || 'de';
  const coll = {};
  const collections = new Proxy(
    {},
    {
      get: (_, h) => (typeof h === 'string' && W.colls.has(h) ? W.collection(h) : undefined),
      has: (_, h) => W.colls.has(h),
    }
  );
  return {
    settings: S,
    shop: {
      name: 'Games 24',
      email: 'kontakt@example.invalid',
      phone: '+49 000 000000',
      url: u.origin,
      secure_url: u.origin,
      domain: 'localhost',
      permanent_domain: 'x.myshopify.com',
      description: '',
      currency: 'EUR',
      money_format: '€{{amount_with_comma_separator}}',
      money_with_currency_format: '€{{amount_with_comma_separator}} EUR',
      enabled_currencies: [{ iso_code: 'EUR' }],
      enabled_payment_types: ['visa', 'master', 'paypal', 'klarna', 'apple_pay'],
      customer_accounts_enabled: true,
      products_count: all.length,
      collections_count: 5,
      locale: 'de',
      address: {
        country: 'Deutschland',
        country_code: 'DE',
        city: 'Musterstadt',
        street: 'Musterstr. 1',
        zip: '00000',
      },
      brand: null,
      policies: [
        { title: 'Datenschutzerklärung', url: '/policies/privacy-policy', handle: 'privacy-policy', body: 'x' },
        { title: 'Widerrufsrecht', url: '/policies/refund-policy', body: 'x' },
        { title: 'AGB', url: '/policies/terms-of-service', body: 'x' },
      ],
      terms_of_service: { title: 'AGB', url: '/policies/terms-of-service', body: 'x' },
      shipping_policy: { title: 'Versand', url: '/policies/shipping-policy', body: 'Versand' },
      refund_policy: { title: 'Widerrufsrecht', url: '/policies/refund-policy', body: 'x' },
      privacy_policy: { title: 'Datenschutz', url: '/policies/privacy-policy', body: 'x' },
      metafields: {},
      accepts_gift_cards: false,
      password_message: 'Wir eröffnen bald',
    },
    request: {
      page_type: type,
      path: u.pathname,
      origin: u.origin,
      host: 'localhost',
      design_mode: false,
      visual_preview_mode: false,
      locale: { ...langs.find((l) => l.iso_code === lang) },
    },
    template: {
      name,
      suffix: null,
      directory: null,
      toString() {
        return name;
      },
    },
    localization: {
      country: c,
      language: langs.find((l) => l.iso_code === lang),
      available_countries: countries,
      available_languages: langs,
      market: { id: 1, handle: 'de' },
    },
    cart: cartDrop(cart),
    customer: null,
    routes: {
      root_url: '/',
      cart_url: '/cart',
      cart_add_url: '/cart/add',
      cart_change_url: '/cart/change',
      cart_update_url: '/cart/update',
      cart_clear_url: '/cart/clear',
      search_url: '/search',
      predictive_search_url: '/search/suggest',
      all_products_collection_url: '/collections/all',
      collections_url: '/collections',
      account_url: '/account',
      account_login_url: '/account/login',
      product_recommendations_url: '/recommendations/products',
      account_addresses_url: '/a',
    },
    linklists: W.menus,
    collections,
    pages: W.pages,
    all_products: {},
    images: {},
    blogs: {},
    canonical_url: u.origin + u.pathname,
    page_title: extra.page_title || 'Games 24',
    page_description: extra.page_description || '',
    content_for_header: `<link rel="stylesheet" href="/cdn/compiled.css"><script>window.Shopify=window.Shopify||{};Shopify.routes={root:'/'};Shopify.locale='${lang}';Shopify.country='${c.iso_code}';Shopify.currency={active:'EUR',rate:'1.0'};Shopify.shop='x';Shopify.theme={role:'main'};window.ShopifyAnalytics={meta:{},lib:{}};</script>`,
    powered_by_link: '',
    theme: { id: 1, role: 'main', name: 't' },
    scheme: 'light',
    __q: u.search.slice(1),
    current_page: +(q.get('page') || 1),
    current_tags: null,
    handle: '',
    recommendations: { products: [], performed: false, products_count: 0, intent: 'related' },
    predictive_search: {
      performed: false,
      resources: { products: [], collections: [], pages: [], articles: [], queries: [] },
      terms: '',
    },
    content_for_index: '',
    ...extra,
  };
}
function route(u, cart) {
  const p = u.pathname.replace(/\/$/, '') || '/',
    q = u.searchParams;
  let m;
  if (p === '/') return ['index', globals(u, cart, 'index', 'index')];
  if ((m = p.match(/^(?:\/collections\/[^/]+)?\/products\/([^/]+)$/))) {
    const b = W.prods.get(decodeURIComponent(m[1]));
    if (!b) return ['404', globals(u, cart, '404', '404'), 404];
    const pr = view(b, q.get('variant'), q.get('option_values'));
    const cm = p.match(/^\/collections\/([^/]+)/);
    return [
      'product',
      globals(u, cart, 'product', 'product', {
        product: pr,
        page_title: pr.title,
        ...(cm ? { collection: { ...W.colls.get(cm[1]) } } : {}),
      }),
    ];
  }
  if (p === '/collections') return ['list-collections', globals(u, cart, 'list-collections', 'list-collections')];
  if ((m = p.match(/^\/collections\/([^/]+)$/))) {
    let c = W.colls.get(m[1]);
    if (m[1] === 'vendors') {
      const v = q.get('q');
      c = {
        ...W.colls.get('all'),
        title: v,
        handle: 'vendors',
        current_vendor: v,
        products: all.filter((x) => x.vendor === v),
        url: '/collections/vendors',
      };
    }
    if (!c) return ['404', globals(u, cart, '404', '404'), 404];
    const f = applyFilters(c.products, q);
    const d = {
      ...c,
      filters: filters(c, q),
      products: f.map((x) => view(x)),
      products_count: f.length,
      all_products_count: c.products.length,
      sort_by: q.get('sort_by') || '',
    };
    const n = q.get('view') === 'brand' || c.template_suffix === 'brand' ? 'collection.brand' : 'collection';
    const g = globals(u, cart, 'collection', 'collection', { collection: d, page_title: c.title });
    if (n.includes('brand'))
      g.template = {
        name: 'collection',
        suffix: 'brand',
        toString() {
          return 'collection.brand';
        },
      };
    return [n, g];
  }
  if (p === '/cart') return ['cart', globals(u, cart, 'cart', 'cart', { page_title: 'Warenkorb' })];
  if (p === '/search') {
    const t = q.get('q') || '';
    const r = t
      ? applyFilters(
          all.filter((x) => x.title.toLowerCase().includes(t.toLowerCase())),
          q
        ).map((x) => ({ ...view(x), object_type: 'product' }))
      : [];
    return [
      'search',
      globals(u, cart, 'search', 'search', {
        search: {
          performed: !!t,
          terms: t,
          results: r,
          results_count: r.length,
          filters: t ? filters({ handle: 'all', products: r }, q) : [],
          sort_options: [
            { value: 'relevance', name: 'Relevanz' },
            { value: 'price-ascending', name: 'Preis, aufsteigend' },
          ],
          sort_by: q.get('sort_by') || '',
          default_sort_by: 'relevance',
          types: ['product'],
        },
        page_title: 'Suche',
      }),
    ];
  }
  if (p === '/search/suggest') {
    const t = q.get('q') || '';
    const r = all
      .filter((x) => x.title.toLowerCase().includes(t.toLowerCase()))
      .slice(0, 8)
      .map((x) => view(x));
    return [
      'search',
      globals(u, cart, 'search', 'search', {
        predictive_search: {
          performed: true,
          terms: t,
          resources: { products: r, collections: [], pages: [], articles: [], queries: [] },
        },
      }),
    ];
  }
  if (p === '/recommendations/products') {
    return [
      'product',
      globals(u, cart, 'product', 'product', {
        product: view(main),
        recommendations: {
          performed: true,
          'performed?': true,
          products: all.slice(8, 8 + (+q.get('limit') || 8)).map((x) => view(x)),
          products_count: 8,
          intent: q.get('intent') || 'related',
        },
      }),
    ];
  }
  if ((m = p.match(/^\/pages\/(.+)$/))) {
    const pg = W.pages[m[1]];
    if (m[1] === 'kontakt')
      return [
        'page.contact',
        globals(u, cart, 'page', 'page', {
          page: { title: 'Kontakt', content: '<p>Schreib uns.</p>', handle: 'kontakt', url: p },
        }),
      ];
    if (!pg) return ['404', globals(u, cart, '404', '404'), 404];
    return ['page', globals(u, cart, 'page', 'page', { page: pg, page_title: pg.title })];
  }
  if (p === '/password') return ['password', globals(u, cart, 'password', 'password')];
  return ['404', globals(u, cart, '404', '404', { page_title: '404' }), 404];
}
const body = (req) =>
  new Promise((r) => {
    const c = [];
    req.on('data', (d) => c.push(d));
    req.on('end', () => r(Buffer.concat(c)));
  });
async function fields(req) {
  const b = await body(req);
  const ct = req.headers['content-type'] || '';
  if (ct.includes('json')) return JSON.parse(b || '{}');
  if (ct.includes('multipart')) {
    const f = await new Response(b, { headers: { 'content-type': ct } }).formData();
    const o = {};
    for (const [k, v] of f) o[k] = v;
    return o;
  }
  return Object.fromEntries(new URLSearchParams(b.toString()));
}
const handler =
  ({ compress }) =>
  async (req, res) => {
    const u = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const p = u.pathname;
    const send = (c, b, t = 'text/html; charset=utf-8', h = {}) => {
      if (compress && c === 200 && /text|javascript|svg/.test(t)) {
        let z = p.startsWith('/cdn/') ? zc.get(p) : null;
        if (!z) {
          const s = b.toString();
          z = zlib.brotliCompressSync(s, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } });
          if (p.startsWith('/cdn/')) zc.set(p, z);
        }
        b = z;
        h = { ...h, 'content-encoding': 'br' };
        if (p.startsWith('/cdn/')) h['cache-control'] = 'public, max-age=31536000, immutable';
      }
      res.writeHead(c, { 'content-type': t, ...h });
      res.end(b);
    };
    try {
      if (p === '/__ctl') {
        Object.assign(ctl, Object.fromEntries([...u.searchParams].map(([k, v]) => [k, +v])));
        return send(200, JSON.stringify(ctl), 'application/json');
      }
      if (p === '/__problems')
        return send(
          200,
          JSON.stringify({ p: [...E.problems], t: [...E.missingT.keys()] }, null, 1),
          'application/json'
        );
      if (p === '/cdn/compiled.css') return send(200, E.compiledCSS, 'text/css');
      if (p.startsWith('/cdn/assets/')) {
        const f = path.join(E.ROOT, 'assets', path.basename(p));
        if (!fs.existsSync(f)) return send(404, '');
        return send(200, fs.readFileSync(f), types[path.extname(f)] || 'application/octet-stream', {
          'cache-control': 'max-age=600',
        });
      }
      if (p.startsWith('/cdn/fonts/')) {
        const [, , , fam, file] = p.split('/');
        let f = '';
        try {
          f = path.join(
            path.dirname(require.resolve(`@fontsource/${path.basename(fam)}/package.json`)),
            'files',
            path.basename(file)
          );
        } catch {}
        return f && fs.existsSync(f) ? send(200, fs.readFileSync(f), 'font/woff2') : send(404, '');
      }
      if (p === '/std-events.js') return send(200, await standardEvents(), 'text/javascript');
      if (p.startsWith('/img/')) {
        const i = imgInfo(p) || { width: 1500, height: 1500, alt: '', __hue: 200 };
        if (p === '/img/logo.svg')
          return send(
            200,
            `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="72" viewBox="0 0 400 72"><text x="0" y="54" font-family="sans-serif" font-weight="800" font-size="56">GAMES 24</text></svg>`,
            'image/svg+xml'
          );
        const w = +u.searchParams.get('width') || i.width,
          h = Math.round((w * i.height) / i.width);
        return send(
          200,
          `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${i.width} ${i.height}"><rect width="100%" height="100%" fill="#f1f1f1"/><rect x="${i.width * 0.16}" y="${i.height * 0.08}" width="${i.width * 0.68}" height="${i.height * 0.84}" rx="20" fill="hsl(${i.__hue} 55% 38%)"/><rect x="${i.width * 0.16}" y="${i.height * 0.08}" width="${i.width * 0.68}" height="${i.height * 0.09}" fill="#fff" opacity=".9"/><text x="50%" y="55%" fill="#fff" font-size="90" text-anchor="middle" font-family="sans-serif" font-weight="700">TESTCOVER</text></svg>`,
          'image/svg+xml',
          { 'cache-control': 'max-age=600' }
        );
      }
      const sid = (req.headers.cookie || '').match(/sid=(\w+)/)?.[1] || Math.random().toString(36).slice(2);
      const ck = { 'set-cookie': `sid=${sid}; Path=/` };
      const cart = getCart(sid);
      if (ctl.delay && !p.startsWith('/cdn')) await new Promise((r) => setTimeout(r, ctl.delay));
      const base = p.replace(/\.js(on)?$/, '');
      const sections = async (ids, url) => {
        const o = {};
        const uu = new URL(url || '/', u);
        const [n, g] = route(uu, cart);
        for (const id of ids) o[id] = await E.renderSectionById(id, n, g);
        return o;
      };
      if (/^\/cart\/(add|change|update|clear)$/.test(base) && req.method === 'POST') {
        const f = await fields(req);
        const op = base.split('/')[2];
        if (op === 'add' && ctl.failAdd) {
          if (ctl.failAdd === 422)
            return send(
              422,
              JSON.stringify({
                status: 422,
                message: 'Cart Error',
                description: 'Der Artikel „Test“ ist bereits ausverkauft.',
              }),
              'application/json',
              ck
            );
          return send(ctl.failAdd, 'x', 'text/html', ck);
        }
        if (op === 'add') {
          const items = f.items || [{ id: f.id, quantity: f.quantity }];
          for (const it of items) {
            const v = all.flatMap((x) => x.variants).find((v) => String(v.id) === String(it.id));
            if (!v || !v.available)
              return send(
                422,
                JSON.stringify({ status: 422, message: 'Cart Error', description: 'Dieser Artikel ist ausverkauft.' }),
                'application/json',
                ck
              );
            const ex = cart.lines.find((l) => l.v === v);
            const nq = (ex?.q || 0) + (+it.quantity || 1);
            if (nq > v.inventory_quantity)
              return send(
                422,
                JSON.stringify({
                  status: 422,
                  message: 'Cart Error',
                  description: `Du kannst nur ${v.inventory_quantity} Stück in den Warenkorb legen.`,
                }),
                'application/json',
                ck
              );
            ex ? (ex.q = nq) : cart.lines.unshift({ v, q: +it.quantity || 1 });
          }
        }
        if (op === 'change') {
          const i = f.line
            ? f.line - 1
            : cart.lines.findIndex((l) => `${l.v.id}:x` === f.id || String(l.v.id) === String(f.id));
          if (cart.lines[i]) {
            if (+f.quantity <= 0) cart.lines.splice(i, 1);
            else if (+f.quantity > cart.lines[i].v.inventory_quantity)
              return send(
                422,
                JSON.stringify({
                  status: 422,
                  message: 'Cart Error',
                  description: 'Nicht genug Bestand',
                  errors: 'Nicht genug Bestand',
                }),
                'application/json',
                ck
              );
            else cart.lines[i].q = +f.quantity;
          }
        }
        if (op === 'clear') cart.lines = [];
        if (op === 'update' && f.note !== undefined) cart.note = f.note;
        const ids = typeof f.sections === 'string' ? f.sections.split(',').filter(Boolean) : f.sections || [];
        const out = op === 'add' ? { ...cartJson(cart).items[0], items: cartJson(cart).items } : cartJson(cart);
        if (ids.length) out.sections = await sections(ids, f.sections_url);
        if (!p.includes('.js') && !(req.headers.accept || '').includes('json') && !ids.length)
          return send(302, '', 'text/html', { ...ck, location: '/cart' });
        return send(200, JSON.stringify(out), 'application/json', ck);
      }
      if (p === '/cart.js' || p === '/cart.json')
        return send(200, JSON.stringify(cartJson(cart)), 'application/json', ck);
      if (p === '/cart' && req.method === 'POST') {
        return send(200, '<h1>CHECKOUT-STUB</h1>', 'text/html', ck);
      }
      if (p === '/localization' && req.method === 'POST') {
        const f = await fields(req);
        if (f.country_code) cart.country = f.country_code;
        if (f.language_code || f.locale_code) cart.lang = f.language_code || f.locale_code;
        return send(302, '', 'text/html', { ...ck, location: f.return_to || '/' });
      }
      if (req.method === 'POST') {
        await body(req);
        return send(200, 'POST-STUB ' + p);
      }
      let m;
      if ((m = p.match(/^\/products\/([^/.]+)\.js$/))) {
        const b = W.prods.get(m[1]);
        return send(
          200,
          JSON.stringify({ id: b.id, title: b.title, variants: b.variants.map((v) => safe(v)) }),
          'application/json'
        );
      }
      const [name, g, code] = route(u, cart);
      const s1 = u.searchParams.get('section_id'),
        sN = u.searchParams.get('sections');
      if (s1) {
        if (ctl.failSection) return send(ctl.failSection, 'err');
        const h = await E.renderSectionById(s1, name, g);
        return h == null ? send(404, '') : send(200, h, 'text/html; charset=utf-8', ck);
      }
      if (sN)
        return send(200, JSON.stringify(await sections(sN.split(','), u.pathname + u.search)), 'application/json', ck);
      let html = await E.renderPage(name, g);
      html = html.replace('https://cdn.shopify.com/storefront/standard-events.js', '/std-events.js');
      send(code || 200, html, 'text/html; charset=utf-8', ck);
    } catch (e) {
      console.error(p, e.message.slice(0, 600));
      send(500, '<pre>' + e.message.slice(0, 2000));
    }
  };
/** Startet die lokale Theme-Simulation. Port 0 wählt einen freien Port. */
export async function startServer({ port = 0, compress = false } = {}) {
  const server = http.createServer(handler({ compress }));
  await new Promise((ok, fail) => {
    server.once('error', fail);
    server.listen(port, '127.0.0.1', ok);
  });
  return {
    url: `http://127.0.0.1:${server.address().port}`,
    ctl,
    problems: () => [...E.problems.keys()],
    missingTranslations: () => [...E.missingT.keys()],
    close: () =>
      new Promise((r) => {
        server.closeAllConnections();
        server.close(r);
      }),
  };
}
if (process.argv[1] === import.meta.filename) {
  const s = await startServer({ port: Number(process.env.PORT) || 4173, compress: process.env.COMPRESS === '1' });
  console.log(`Theme-Simulation: ${s.url}`);
}
