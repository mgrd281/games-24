import { setWorld } from './engine.mjs';
let imgs = new Map();
const hues = [210, 340, 150, 30, 270, 0, 190, 50];
export const mk = (name, w, h, alt, hue = 210) => {
  const src = `/img/${name}.svg`;
  const o = {
    id: imgs.size + 1,
    src,
    width: w,
    height: h,
    alt: alt || '',
    aspect_ratio: w / h,
    media_type: 'image',
    'attached_to_variant?': false,
    variants: [],
    presentation: { focal_point: '50.0% 50.0%' },
    __hue: hue,
    toString() {
      return src;
    },
    position: 1,
  };
  o.preview_image = o;
  imgs.set(src, o);
  return o;
};
export const imgInfo = (p) => imgs.get(p);
let vid = 40000000000001,
  pid = 9000000000001,
  ov = 600001;
const prods = new Map();
const mf = (value, type = 'x') => ({
  value,
  type,
  toString() {
    return String(value);
  },
});
export function product({
  handle,
  title,
  vendor = 'Rockstar Games',
  options = {},
  variants,
  price = 5999,
  compare = null,
  desc = '',
  tags = [],
  profile = null,
  boxed = false,
  type = 'Videospiel',
  media = 2,
  available = true,
  acc = [],
  hue = 210,
  qty = 12,
  versand_ab = null,
}) {
  const names = Object.keys(options);
  const p = {
    id: pid++,
    handle,
    title,
    vendor,
    type,
    tags,
    url: `/products/${handle}`,
    description: desc,
    content: desc,
    'gift_card?': false,
    template_suffix: null,
    published_at: '2026-12-01',
    created_at: '2026-12-01',
    options: names.length ? names : ['Title'],
    requires_selling_plan: false,
    selling_plan_groups: [],
    'quantity_price_breaks_configured?': false,
    has_only_default_variant: !names.length,
  };
  p.media = [];
  for (let i = 0; i < media; i++) {
    const m = mk(`${handle}-${i + 1}`, 1500, i ? 1500 : 1875, `${title} – Bild ${i + 1}`, hue + i * 25);
    m.position = i + 1;
    p.media.push(m);
  }
  p.images = p.media;
  p.featured_media = p.media[0];
  p.featured_image = p.media[0];
  const combos = names.length
    ? names.reduce((a, n) => a.flatMap((x) => options[n].map((v) => [...x, v])), [[]])
    : [['Default Title']];
  p.variants = combos.map((c, i) => {
    const o = (variants || [])[i] || {};
    const av = o.available ?? available;
    const v = {
      id: vid++,
      title: c.join(' / '),
      options: c,
      option1: c[0],
      option2: c[1],
      option3: c[2],
      price: o.price ?? price,
      compare_at_price: o.compare ?? compare,
      available: av,
      sku: `${handle}-${i}`,
      barcode: '',
      inventory_management: 'shopify',
      inventory_policy: 'deny',
      inventory_quantity: av ? (o.qty ?? qty) : 0,
      quantity_rule: { min: 1, max: null, increment: 1 },
      quantity_price_breaks: [],
      requires_shipping: true,
      taxable: true,
      featured_media: null,
      featured_image: null,
      metafields: { custom: {} },
      selling_plan_allocations: [],
      store_availabilities: [],
      product: p,
      url: `${p.url}?variant=${vid - 1}`,
      unit_price: null,
      unit_price_measurement: null,
      image: null,
      weight: 100,
      matched: true,
    };
    if (o.media && p.media[o.media - 1]) {
      const m = p.media[o.media - 1];
      v.featured_media = m;
      v.featured_image = m;
      v.image = m;
      m['attached_to_variant?'] = true;
      m.variants.push(v);
    }
    if (o.acc) v.metafields.custom.passend_dazu = mf(o.acc);
    return v;
  });
  p.variants_count = p.variants.length;
  p.metafields = {
    custom: {},
    reviews: {},
    shopify: {},
    'shopify--discovery--product_recommendation': { complementary_products: { value: acc } },
  };
  if (profile) p.metafields.custom.game_profile = mf(profile);
  if (boxed) p.metafields.custom.code_in_box = mf(true);
  if (versand_ab) p.metafields.custom.versand_ab = mf(versand_ab, 'date');
  const ps = p.variants.map((v) => v.price);
  p.price = Math.min(...ps);
  p.price_min = p.price;
  p.price_max = Math.max(...ps);
  p.price_varies = p.price_min != p.price_max;
  const cs = p.variants.map((v) => v.compare_at_price).filter(Boolean);
  p.compare_at_price = cs[0] || null;
  p.compare_at_price_min = cs[0] || 0;
  p.compare_at_price_max = cs[0] || 0;
  p.compare_at_price_varies = false;
  p.available = p.variants.some((v) => v.available);
  p.first_available_variant = p.variants.find((v) => v.available);
  p.__opts = options;
  p.__valIds = Object.fromEntries(names.map((n) => [n, options[n].map(() => ov++)]));
  prods.set(handle, p);
  p.valueOf = undefined;
  delete p.valueOf;
  return p;
}
export function view(p, variantId, optionValues) {
  // product drop for a request with a selected variant
  const v = { ...p };
  const own = p.variants.find((x) => String(x.id) === String(variantId));
  let sel = own;
  if (!sel && optionValues) {
    const ids = String(optionValues).split(',');
    const vals = p.options.map((n, i) => p.__opts[n]?.[p.__valIds[n].findIndex((x) => ids.includes(String(x)))]);
    sel = p.variants.find((x) => x.options.every((o, i) => o === vals[i]));
  }
  v.selected_variant = sel || null;
  v.selected_or_first_available_variant = sel || p.first_available_variant || p.variants[0];
  const cur = v.selected_or_first_available_variant;
  v.options_with_values = p.options.map((n, i) => ({
    name: n,
    position: i + 1,
    selected_value: cur.options[i],
    values: (p.__opts[n] || ['Default Title']).map((x, j) => {
      const vv = p.variants.find((q) => q.options.every((o, k) => (k === i ? o === x : o === cur.options[k])));
      return {
        id: p.__valIds[n]?.[j] || 0,
        name: x,
        available: p.variants.some((q) => q.options[i] === x && q.available),
        selected: cur.options[i] === x,
        swatch: null,
        product_url: null,
        variant: vv || null,
        size: x.length,
        toString() {
          return x;
        },
      };
    }),
  }));
  v.options_by_name = Object.fromEntries(v.options_with_values.map((o) => [o.name, o]));
  return v;
}
const gta = `<p>Willkommen in einer riesigen offenen Welt. Dieser Beschreibungstext ist ein Platzhalter der lokalen Prüfumgebung und stammt nicht aus dem Shop.</p><h3>Das erwartet dich</h3><ul><li>Einzelspieler-Kampagne mit umfangreicher Geschichte</li><li>Online-Modus für bis zu 30 Spieler</li></ul><div class="game-article__extra"><h3>Technische Daten</h3><dl class="game-specs__list"><div><dt>Erscheinungsdatum</dt><dd>19.11.2026</dd></div><div><dt>Genre</dt><dd>Action-Adventure</dd></div><div><dt>Sprache</dt><dd>Deutsch, Englisch</dd></div><div><dt>Hersteller</dt><dd>Beispiel Publisher GmbH</dd></div></dl></div>`;
export const headset = product({
  handle: 'pulse-headset',
  title: 'Kabelloses Headset Pulse Elite für PlayStation 5',
  vendor: 'Sony',
  type: 'Zubehör',
  price: 14999,
  tags: ['PC', 'PS5'],
  compare: 16999,
  hue: 30,
});
export const controller = product({
  handle: 'dualsense-controller',
  title: 'DualSense Wireless-Controller – Midnight Black',
  vendor: 'Sony',
  type: 'Zubehör',
  price: 7499,
  options: { Farbe: ['Midnight Black', 'White'] },
  variants: [{}, { available: false }],
  hue: 0,
});
export const card = product({
  handle: 'psn-guthaben-50',
  title: 'PlayStation Store Guthaben 50 €',
  vendor: 'Sony',
  type: 'Guthaben',
  price: 5000,
  hue: 200,
});
export const main = product({
  handle: 'grand-game-vi',
  title: 'Grand Game VI – Standard Edition (PS5 / Xbox Series X|S) Code in der Box',
  options: { Plattform: ['PS5', 'Xbox Series X|S'] },
  variants: [
    { media: 1, acc: [headset, controller, card] },
    { media: 2, price: 6499 },
  ],
  media: 4,
  compare: 7999,
  price: 6999,
  desc: gta,
  boxed: true,
  profile: {
    title: 'Grand Game VI',
    short_title: 'Grand Game VI',
    edition: 'Standard Edition',
    genre: 'Action-Adventure',
    rating: 'USK 18',
  },
  hue: 300,
});
export const editions = product({
  handle: 'legendenliga-27',
  title: 'Legendenliga 27 – Weltmeisterschafts- und Donaudampfschifffahrtsgesellschafts-Edition',
  vendor: 'Electronic Arts',
  options: {
    Plattform: ['PS5', 'PS4', 'Xbox Series X|S', 'Nintendo Switch 2', 'PC'],
    Edition: ['Standard', 'Deluxe', 'Ultimate'],
  },
  variants: Array.from({ length: 15 }, (_, i) => ({ price: 5999 + (i % 3) * 2000, available: i !== 4 && i !== 14 })),
  desc: gta,
  media: 3,
  profile: null,
  hue: 120,
});
export const soldout = product({
  handle: 'zelda-aequivalent',
  title: 'Abenteuer im Zauberreich – Nintendo Switch 2',
  vendor: 'Nintendo',
  available: false,
  price: 7999,
  hue: 140,
  desc: gta,
});
export const preorder = product({
  handle: 'sternenreise-ps5',
  title: 'Sternenreise – Vorbestellung (PS5)',
  vendor: 'Ubisoft',
  price: 6999,
  tags: ['Vorbestellung'],
  hue: 240,
  desc: gta,
  versand_ab: '2027-03-12',
});
const names = [
  ['Rennlegenden 5', 'Microsoft', 4999],
  ['Schattenkrieger: Die Rückkehr der Königin – Definitive Edition', 'Ubisoft', 2999, 4999],
  ['Bauernhof-Simulator 27', 'GIANTS Software', 3999],
  ['Mystische Wälder', 'Nintendo', 5499],
  ['Fußballmanager 2027', 'Sega', 3499, 4499],
  ['Drachenfeuer III', 'CD Projekt', 5999],
  ['Zombieküste 2 – Tag-Eins-Edition (uncut)', 'Deep Silver', 4499],
  ['Weltraumstation Alpha', 'Bethesda', 1999],
];
export const more = Array.from({ length: 32 }, (_, i) => {
  const n = names[i % 8];
  return product({
    handle: `spiel-${i + 1}`,
    title: n[0] + (i > 7 ? ` (${i + 1})` : ''),
    vendor: n[1],
    price: n[2],
    compare: n[3] || null,
    hue: (i * 47) % 360,
    available: i % 9 !== 8,
    media: (i % 3) + 1,
  });
});
export const all = [main, editions, preorder, soldout, headset, controller, card, ...more];
export const colls = new Map();
const coll = (handle, title, list, o = {}) => {
  const c = {
    id: 300000 + colls.size,
    handle,
    title,
    url: `/collections/${handle}`,
    description: o.description || '',
    products: list,
    all_products_count: list.length,
    products_count: list.length,
    image: null,
    featured_image: list[0]?.featured_media,
    default_sort_by: 'best-selling',
    sort_by: '',
    sort_options: [
      ['manual', 'Empfohlen'],
      ['best-selling', 'Meistverkauft'],
      ['title-ascending', 'Alphabetisch, A–Z'],
      ['price-ascending', 'Preis, aufsteigend'],
      ['price-descending', 'Preis, absteigend'],
      ['created-descending', 'Datum, neu nach alt'],
    ].map(([value, name]) => ({ value, name })),
    filters: [],
    metafields: { custom: {} },
    current_vendor: null,
    current_type: null,
    template_suffix: null,
    metafields: { custom: {} },
  };
  colls.set(handle, c);
  return c;
};
coll('all', 'Produkte', all);
coll('ps5', 'PlayStation 5', all.slice(0, 20), { description: '<p>Alle Spiele für PlayStation 5.</p>' });
coll('xbox', 'Xbox Series X|S', more.slice(0, 12));
coll('switch', 'Nintendo Switch', more.slice(4, 9));
coll('leer', 'Leere Kategorie', []);
const rk = coll('marke-rockstar-games', 'Rockstar Games', [main], { description: '<p>Spiele von Rockstar Games.</p>' });
rk.template_suffix = 'brand';
export const filters = (c, q) => {
  const on = q.getAll('filter.v.availability').includes('1');
  const base = `/collections/${c.handle}`;
  const mkv = (param, value, label, count) => {
    const act = q.getAll(param).includes(value);
    const u = new URLSearchParams(q);
    u.delete('section_id');
    u.delete('page');
    if (act) {
      const r = u.getAll(param).filter((x) => x !== value);
      u.delete(param);
      r.forEach((x) => u.append(param, x));
    } else u.append(param, value);
    const add = new URLSearchParams(q);
    add.append(param, value);
    return {
      label,
      value,
      count,
      active: act,
      param_name: param,
      url_to_add: base + '?' + add,
      url_to_remove: base + '?' + u,
      swatch: null,
      image: null,
    };
  };
  const list = (label, param, vals, extra = {}) => {
    const v = vals.map((x) => mkv(param, x[0], x[1], x[2]));
    const u = new URLSearchParams(q);
    u.delete(param);
    return {
      label,
      param_name: param,
      type: 'list',
      presentation: 'text',
      operator: 'OR',
      values: v,
      active_values: v.filter((x) => x.active),
      inactive_values: v.filter((x) => !x.active),
      url_to_remove: base + '?' + u,
      ...extra,
    };
  };
  const vendors = [...new Set(c.products.map((p) => p.vendor))];
  const pg = q.get('filter.v.price.gte'),
    pl = q.get('filter.v.price.lte');
  return [
    list('Verfügbarkeit', 'filter.v.availability', [
      ['1', 'Auf Lager', c.products.filter((p) => p.available).length],
      ['0', 'Ausverkauft', c.products.filter((p) => !p.available).length],
    ]),
    {
      label: 'Preis',
      param_name: 'filter.v.price',
      type: 'price_range',
      min_value: { param_name: 'filter.v.price.gte', value: pg ? +pg * 100 : null, label: 'Von' },
      max_value: { param_name: 'filter.v.price.lte', value: pl ? +pl * 100 : null, label: 'Bis' },
      range_max: Math.max(0, ...c.products.map((p) => p.price)),
      url_to_remove: base,
      values: [],
      active_values: [],
      inactive_values: [],
    },
    list(
      'Marke',
      'filter.p.vendor',
      vendors.map((v) => [v, v, c.products.filter((p) => p.vendor === v).length])
    ),
  ];
};
export const applyFilters = (list, q) => {
  let r = list;
  const a = q.getAll('filter.v.availability'),
    v = q.getAll('filter.p.vendor'),
    g = q.get('filter.v.price.gte'),
    l = q.get('filter.v.price.lte'),
    s = q.get('sort_by');
  if (a.length) r = r.filter((p) => a.includes(p.available ? '1' : '0'));
  if (v.length) r = r.filter((p) => v.includes(p.vendor));
  if (g) r = r.filter((p) => p.price >= g * 100);
  if (l) r = r.filter((p) => p.price <= l * 100);
  r = [...r];
  if (s === 'price-ascending') r.sort((x, y) => x.price - y.price);
  if (s === 'price-descending') r.sort((x, y) => y.price - x.price);
  if (s === 'title-ascending') r.sort((x, y) => x.title.localeCompare(y.title));
  return r;
};
const L = (title, url, links = [], object = null) => ({
  title,
  url,
  links,
  active: false,
  child_active: false,
  current: false,
  child_current: false,
  levels: links.length ? 1 : 0,
  type: 'collection_link',
  object,
  handle: title.toLowerCase(),
});
const main_ = [
  L('PlayStation', '/collections/ps5', [L('PS5 Spiele', '/collections/ps5'), L('Zubehör', '/collections/all')]),
  L('Xbox', '/collections/xbox', [L('Xbox Series X|S', '/collections/xbox')]),
  L('Nintendo', '/collections/switch'),
  L('Vorbestellungen', '/collections/all'),
  L('Guthabenkarten', '/collections/all'),
];
const menus = {
  'main-menu': { title: 'Hauptmenü', links: main_, levels: 2, handle: 'main-menu' },
  footer: { title: 'Footer', links: [L('Suche', '/search')], levels: 1 },
};
const logo = mk('logo', 400, 72, 'Games 24', 0);
const pages = {};
for (const h of [
  'impressum',
  'kontaktinformationen',
  'versand-und-lieferung',
  'allgemeine-geschaeftsbedingungen',
  'widerrufsbelehrung',
  'reklamation-und-gewaehrleistung',
  'jugendschutz-und-altersfreigaben',
])
  pages[h] = {
    title: h.replace(/-/g, ' '),
    url: `/pages/${h}`,
    content: `<p>Platzhalterseite ${h}</p>`,
    published_at: '2026-12-01',
    handle: h,
    id: h.length,
  };
export const W = {
  colls_view: (h) => W.collection(h),
  menus,
  pages,
  image: (s) => (s.includes('Game-24') ? logo : mk('demo', 2000, 1300, 'Demo', 90)),
  byPath: (p) => imgs.get(p) || { width: 1500, height: 1500, alt: '' },
  collection: (h) => (colls.has(h) ? { ...colls.get(h), products: colls.get(h).products.map((x) => view(x)) } : null),
  product: (h) => (prods.has(h) ? view(prods.get(h)) : null),
  prods,
  colls,
};
setWorld(W);
