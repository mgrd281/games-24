import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { Liquid, Tag, Value, Drop, evalToken } from 'liquidjs';
export const ROOT = path.resolve(import.meta.dirname, '../..');
/** Shopify erlaubt Kommentare und Kommas am Ende in JSON-Dateien des Themes. */
export const parseThemeJson = (s) =>
  JSON.parse(
    s
      .replace(/("(?:\\.|[^"\\])*")|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, (_, q) => q || '')
      .replace(/("(?:\\.|[^"\\])*")|,(\s*[}\]])/g, (_, q, c) => q || c)
  );
const jsonc = parseThemeJson;
const rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
export const de = jsonc(rd('locales/de.json')),
  en = jsonc(rd('locales/en.default.json'));
const schemaDe = jsonc(rd('locales/de.schema.json'));
export const problems = new Map();
const note = (k) => problems.set(k, (problems.get(k) || 0) + 1);
export class Color extends Drop {
  constructor(h) {
    super();
    this.hex = h;
    const m = h
      .replace('#', '')
      .match(/../g)
      .map((x) => parseInt(x, 16));
    [this.red, this.green, this.blue] = m;
    this.alpha = m[3] !== undefined ? m[3] / 255 : 1;
  }
  get rgb() {
    return `${this.red} ${this.green} ${this.blue}`;
  }
  get rgba() {
    return `${this.red} ${this.green} ${this.blue} / ${this.alpha.toFixed(1)}`;
  }
  get hue() {
    return this.hsl()[0];
  }
  get saturation() {
    return this.hsl()[1];
  }
  get lightness() {
    return this.hsl()[2];
  }
  hsl() {
    let r = this.red / 255,
      g = this.green / 255,
      b = this.blue / 255,
      M = Math.max(r, g, b),
      m = Math.min(r, g, b),
      l = (M + m) / 2,
      d = M - m,
      h = 0,
      s = 0;
    if (d) {
      s = d / (1 - Math.abs(2 * l - 1));
      h = M == r ? ((g - b) / d) % 6 : M == g ? (b - r) / d + 2 : (r - g) / d + 4;
      h = Math.round(h * 60);
      if (h < 0) h += 360;
    }
    return [h, Math.round(s * 100), Math.round(l * 100)];
  }
  valueOf() {
    return this.hex.toLowerCase();
  }
  toString() {
    return this.valueOf();
  }
}
const toColor = (v) =>
  v instanceof Color ? v : typeof v === 'string' && /^#[0-9a-f]{6,8}$/i.test(v) ? new Color(v) : v;
const FAM = {
  newsreader: ['Newsreader', 'serif'],
  red_hat_display: ['Red Hat Display', 'sans-serif'],
  work_sans: ['Work Sans', 'sans-serif'],
  anonymous_pro: ['Anonymous Pro', 'monospace'],
};
export const font = (s) => {
  if (!s) return null;
  const m = s.match(/^(.*)_([nio])(\d)$/);
  const f = FAM[m[1]] || [m[1], 'sans-serif'];
  return {
    family: f[0],
    fallback_families: f[1],
    weight: +m[3] * 100,
    style: m[2] == 'n' ? 'normal' : 'italic',
    'system?': false,
    system: false,
  };
};
const src = new Map(),
  styles = [];
const clean = (name, s) => {
  s = s.replace(/\{%-?\s*doc\s*-?%\}[\s\S]*?\{%-?\s*enddoc\s*-?%\}/g, '');
  let schema = {};
  s = s.replace(/\{%-?\s*schema\s*-?%\}([\s\S]*?)\{%-?\s*endschema\s*-?%\}/, (_, j) => {
    schema = jsonc(j);
    return '';
  });
  s = s.replace(/\{%-?\s*stylesheet\s*-?%\}([\s\S]*?)\{%-?\s*endstylesheet\s*-?%\}/g, (_, c) => {
    styles.push(`/* ${name} */\n` + c);
    return '';
  });
  s = s.replace(/\{%-?\s*javascript\s*-?%\}[\s\S]*?\{%-?\s*endjavascript\s*-?%\}/g, '');
  // Ruby-Liquid tolerates these; liquidjs does not
  s = s.replace(/\{%-?\s*form [\s\S]*?%\}/g, (m) => m.replace(/\n/g, ' '));
  return { s, schema };
};
for (const d of ['sections', 'blocks', 'snippets', 'layout'])
  for (const f of fs.readdirSync(path.join(ROOT, d)))
    if (f.endsWith('.liquid')) src.set(`${d}/${f.slice(0, -7)}`, clean(`${d}/${f}`, rd(`${d}/${f}`)));
export const compiledCSS = styles.join('\n');
export const engine = new Liquid({
  fs: {
    readFileSync: (f) => src.get('snippets/' + f)?.s ?? (note('missing snippet ' + f), ''),
    readFile: async (f) => src.get('snippets/' + f)?.s ?? '',
    existsSync: (f) => true,
    exists: async () => true,
    resolve: (r, f) => f,
    contains: () => true,
  },
  relativeReference: false,
  cache: true,
  strictFilters: true,
  strictVariables: false,
  jsTruthy: false,
  ownPropertyOnly: false,
  extname: '',
});
const splitArgs = (s) => {
  const o = [];
  let q = null,
    c = '',
    p = 0;
  for (const ch of s) {
    if (q) {
      c += ch;
      if (ch == q) q = null;
      continue;
    }
    if (ch == '"' || ch == "'") {
      q = ch;
      c += ch;
      continue;
    }
    if (ch == '(' || ch == '[') p++;
    if (ch == ')' || ch == ']') p--;
    if (ch == ',' && !p) {
      o.push(c);
      c = '';
      continue;
    }
    c += ch;
  }
  o.push(c);
  return o.map((x) => x.trim()).filter(Boolean);
};
const parseArgs = (s, l) => {
  const pos = [],
    kw = {};
  for (const a of splitArgs(s)) {
    const m = a.match(/^([\w.\-]+)\s*:\s*([\s\S]+)$/);
    if (m) kw[m[1]] = new Value(m[2], l);
    else pos.push(new Value(a, l));
  }
  return { pos, kw };
};
function* ev(v, ctx) {
  return yield v.value(ctx);
}
const blockTag = (end, run) =>
  class extends Tag {
    constructor(t, rem, l, parser) {
      super(t, rem, l);
      this.a = parseArgs(t.args.replace(/\s*-?\s*$/, ''), l);
      this.raw = t.args;
      this.tpls = [];
      while (rem.length) {
        const n = rem.shift();
        if (n.name === end) return;
        this.tpls.push(parser.parseToken(n, rem));
      }
      throw Error('unclosed ' + t.name);
    }
    *render(ctx, em) {
      yield* run.call(this, ctx, em);
    }
  };
engine.registerTag(
  'style',
  blockTag('endstyle', function* (ctx, em) {
    em.write('<style data-shopify>');
    yield this.liquid.renderer.renderTemplates(this.tpls, ctx, em);
    em.write('</style>');
  })
);
const FORMS = {
  product: ['/cart/add', 'shopify-product-form'],
  cart: ['/cart', 'cart'],
  customer: ['/contact#newsletter', 'contact-form'],
  contact: ['/contact', 'contact-form'],
  localization: ['/localization', 'shopify-localization-form'],
  storefront_password: ['/password', 'storefront-password-form'],
  new_comment: ['#', 'comment-form'],
};
engine.registerTag(
  'form',
  blockTag('endform', function* (ctx, em) {
    const type = yield* ev(this.a.pos[0], ctx);
    const at = {};
    for (const k in this.a.kw) at[k] = yield* ev(this.a.kw[k], ctx);
    const [act, cls] = FORMS[type] || ['#', 'f'];
    const cl = at.class || cls;
    delete at.class;
    let h = `<form method="post" action="${act}" accept-charset="UTF-8" class="${cl}" enctype="multipart/form-data"`;
    for (const k in at) if (k != 'return_to') h += ` ${k}="${at[k]}"`;
    h += `><input type="hidden" name="form_type" value="${type}"><input type="hidden" name="utf8" value="✓">`;
    em.write(h);
    ctx.push({ form: { id: at.id, errors: null, 'posted_successfully?': false, set_as_default_checkbox: '' } });
    yield this.liquid.renderer.renderTemplates(this.tpls, ctx, em);
    ctx.pop();
    em.write('</form>');
  })
);
engine.registerTag(
  'paginate',
  class extends Tag {
    constructor(t, rem, l, parser) {
      super(t, rem, l);
      const m = t.args.match(/^\s*([\s\S]+?)\s+by\s+([\w.]+)([\s\S]*)$/);
      this.e = m[1];
      this.v = new Value(m[1], l);
      this.by = new Value(m[2], l);
      this.tpls = [];
      while (rem.length) {
        const n = rem.shift();
        if (n.name === 'endpaginate') return;
        this.tpls.push(parser.parseToken(n, rem));
      }
    }
    *render(ctx, em) {
      let list = (yield* ev(this.v, ctx)) || [];
      const by = Number(yield* ev(this.by, ctx)) || 24;
      const all = list.__all || list;
      const isMain = /^(collection\.products|search\.results)$/.test(this.e);
      const page = isMain ? ctx.globals.current_page || 1 : 1;
      const pages = Math.max(1, Math.ceil(all.length / by));
      const slice = all.slice((page - 1) * by, page * by);
      slice.__all = all;
      const base = ctx.globals.request.path;
      const q = (n) => {
        const u = new URLSearchParams(ctx.globals.__q || '');
        u.delete('section_id');
        u.set('page', n);
        return base + '?' + u;
      };
      const parts = [];
      for (let i = 1; i <= pages; i++) parts.push({ title: String(i), is_link: i != page, url: q(i) });
      const pg = {
        current_page: page,
        current_offset: (page - 1) * by,
        items: all.length,
        pages,
        page_size: by,
        parts,
        previous: page > 1 ? { title: '«', url: q(page - 1), is_link: true } : null,
        next: page < pages ? { title: '»', url: q(page + 1), is_link: true } : null,
      };
      const path_ = this.e.split('.');
      let holder = null,
        old;
      if (path_.length > 1) {
        holder = yield* ev(new Value(path_.slice(0, -1).join('.'), this.liquid), ctx);
        old = holder?.[path_.at(-1)];
        if (holder) holder[path_.at(-1)] = slice;
      }
      ctx.push({ paginate: pg });
      try {
        yield this.liquid.renderer.renderTemplates(this.tpls, ctx, em);
      } finally {
        ctx.pop();
        if (holder) holder[path_.at(-1)] = old;
      }
    }
  }
);
// settings
let W;
export const setWorld = (w) => {
  W = w;
};
const resolveDyn = (str, scope) => {
  const m = str.match(/^\s*\{\{-?\s*([\s\S]+?)\s*-?\}\}\s*$/);
  if (m && !m[1].includes('|')) {
    return engine.evalValueSync(m[1], scope);
  }
  return str.includes('{{') ? engine.parseAndRenderSync(str, scope) : str;
};
const tschema = (s) => s;
export function coerce(def, val, scope) {
  let v = val === undefined ? def.default : val;
  if (typeof v === 'string' && v.startsWith('t:'))
    v =
      v
        .slice(2)
        .split('.')
        .reduce((a, k) => a?.[k], schemaDe) ?? v;
  if (typeof v === 'string' && v.includes('{{')) v = resolveDyn(v, scope);
  switch (def.type) {
    case 'color':
      return v ? toColor(v) : null;
    case 'color_palette': {
      const o = {};
      for (const k in v) o[k] = toColor(v[k]);
      return o;
    }
    case 'font_picker':
      return typeof v === 'string' ? font(v) : v;
    case 'image_picker':
      return typeof v === 'string' && v ? W.image(v) : v || null;
    case 'collection':
      return typeof v === 'string' ? (v ? W.collection(v) : null) : v || null;
    case 'product':
      return typeof v === 'string' ? (v ? W.product(v) : null) : v || null;
    case 'collection_list':
      return (v || []).map((x) => (typeof x === 'string' ? W.collection(x) : x));
    case 'product_list':
      return (v || []).map((x) => (typeof x === 'string' ? W.product(x) : x));
    case 'link_list':
      return typeof v === 'string' ? W.menus[v] || { links: [], title: '' } : v;
    case 'url':
      return typeof v === 'string' ? v.replace(/^shopify:\/\//, '/') : v;
    case 'checkbox':
      return !!v;
    case 'number':
    case 'range':
      return v === undefined ? null : Number(v);
    case 'video':
    case 'video_url':
    case 'blog':
    case 'article':
    case 'page':
    case 'metaobject':
      return typeof v === 'string' ? null : v || null;
    default:
      return v === undefined ? null : v;
  }
}
const settingsOf = (schema, given, scope) => {
  const o = {};
  const defs = new Set();
  for (const d of schema.settings || [])
    if (d.id) {
      defs.add(d.id);
      o[d.id] = coerce(d, given?.[d.id], scope);
    }
  return o;
};
export function globalSettings() {
  const sch = jsonc(rd('config/settings_schema.json')),
    cur = jsonc(rd('config/settings_data.json')).current;
  const o = {};
  for (const g of sch)
    for (const d of g.settings || []) if (d.type === 'color_palette') o[d.id] = coerce(d, cur[d.id], {});
  for (const g of sch)
    for (const d of g.settings || [])
      if (d.id && d.type !== 'color_palette') o[d.id] = coerce(d, cur[d.id], { settings: o });
  return o;
}
const parsed = new Map();
const tpl = (k) => {
  if (!parsed.has(k)) {
    const s = src.get(k);
    if (!s) {
      note('missing ' + k);
      return null;
    }
    parsed.set(k, engine.parse(s.s, k));
  }
  return parsed.get(k);
};
function* renderBlock(id, def, ctx, extra) {
  const k = 'blocks/' + def.type;
  const s = src.get(k);
  if (def.disabled) return '';
  if (!s) {
    note('unknown block ' + def.type);
    return '';
  }
  const g = ctx.globals;
  const closest = extra.closest;
  const scope = { ...g, closest };
  const st = settingsOf(s.schema, def.settings, { ...scope, ...extra.vars });
  const uid = extra.prefix + id;
  const order = (def.block_order || Object.keys(def.blocks || {})).filter(
    (i) => def.blocks[i] && !def.blocks[i].static && !def.blocks[i].disabled
  );
  const block = {
    id: uid,
    type: def.type,
    settings: st,
    shopify_attributes: '',
    blocks: order.map((i) => ({ id: extra.prefix + i, type: def.blocks[i].type, settings: def.blocks[i].settings })),
    __def: def,
    __prefix: extra.prefix,
  };
  return yield engine.render(
    tpl(k),
    { ...extra.vars },
    { globals: { ...g, closest, block, ...(closest.product ? {} : {}) } }
  );
}
engine.registerTag(
  'content_for',
  class extends Tag {
    constructor(t, rem, l) {
      super(t, rem, l);
      this.a = parseArgs(t.args, l);
    }
    *render(ctx, em) {
      const kind = yield* ev(this.a.pos[0], ctx);
      const kw = {};
      const closest = { ...(ctx.globals.closest || {}) };
      for (const k in this.a.kw) {
        const v = yield* ev(this.a.kw[k], ctx);
        if (k.startsWith('closest.')) closest[k.slice(8)] = v;
        else kw[k] = v;
      }
      const g = ctx.globals;
      const holder = g.block?.__def || g.section?.__def;
      const prefix = g.block ? g.block.__prefix : (g.section.id + '-').replace(/[^\w-]/g, '_');
      if (!holder) return;
      if (kind === 'blocks') {
        for (const id of holder.block_order || Object.keys(holder.blocks || {})) {
          const d = holder.blocks?.[id];
          if (!d || d.static) continue;
          em.write(yield* renderBlock(id, d, ctx, { closest, vars: kw, prefix }));
        }
      } else {
        const { type, id, ...vars } = kw;
        const d = holder.blocks?.[id] ||
          Object.values(holder.blocks || {}).find((b) => b.static && b.type === type && !0) || {
            type,
            settings: {},
            blocks: {},
          };
        em.write(yield* renderBlock(id, { ...d, type: type || d.type }, ctx, { closest, vars, prefix }));
      }
    }
  }
);
export async function renderSection(id, def, globals, index, location) {
  const k = 'sections/' + def.type;
  const s = src.get(k);
  if (def.disabled) return '';
  if (!s) {
    note('unknown section ' + def.type);
    return '';
  }
  const closest = {};
  for (const n of ['product', 'collection', 'article', 'blog', 'page']) if (globals[n]) closest[n] = globals[n];
  const section = {
    id,
    type: def.type,
    index,
    index0: (index || 1) - 1,
    location,
    settings: settingsOf(s.schema, def.settings, { ...globals, closest }),
    __def: def,
    shopify_attributes: '',
  };
  const order = (def.block_order || Object.keys(def.blocks || {})).filter(
    (i) => def.blocks?.[i] && !def.blocks[i].static
  );
  const pfx = (id + '-').replace(/[^\w-]/g, '_');
  section.blocks = order.map((i) => ({
    id: pfx + i,
    type: def.blocks[i].type,
    settings: def.blocks[i].settings || {},
    shopify_attributes: '',
  }));
  const t = s.schema.tag || 'div';
  let html;
  try {
    html = await engine.render(tpl(k), {}, { globals: { ...globals, section, closest, block: undefined } });
  } catch (e) {
    note(`ERR ${def.type}: ${e.message.slice(0, 300)}`);
    html = `<!-- ERR ${def.type} -->`;
  }
  const wrap = s.schema.tag === null ? 'div' : t;
  return `<${wrap} id="shopify-section-${id}" class="shopify-section ${s.schema.class || ''}">${html}</${wrap}>`;
}
export const group = async (name, globals) => {
  const j = jsonc(rd(`sections/${name}.json`));
  let o = '';
  let i = 0;
  for (const id of j.order) {
    i++;
    const sid = `sections--1__${id}`;
    o += (
      await renderSection(sid, j.sections[id], globals, null, name === 'header-group' ? 'header' : 'footer')
    ).replace('class="shopify-section ', `class="shopify-section shopify-section-group-${name} `);
  }
  return o;
};
engine.registerTag(
  'sections',
  class extends Tag {
    constructor(t, r, l) {
      super(t, r, l);
      this.v = new Value(t.args, l);
    }
    *render(ctx, em) {
      const n = yield* ev(this.v, ctx);
      em.write(yield group(n, ctx.globals));
    }
  }
);
engine.registerTag(
  'section',
  class extends Tag {
    constructor(t, r, l) {
      super(t, r, l);
      this.a = parseArgs(t.args, l);
    }
    *render(ctx, em) {
      const n = yield* ev(this.a.pos[0], ctx);
      em.write(yield renderSection(n, { type: n, settings: {} }, ctx.globals, null, 'static'));
    }
  }
);
export const template = (name) => jsonc(rd(`templates/${name}.json`));
export async function renderPage(name, globals, { layout } = {}) {
  const j = template(name);
  let out = '',
    i = 0;
  for (const id of j.order) {
    i++;
    out += await renderSection(`template--1__${id}`, j.sections[id], globals, i, 'template');
  }
  const l = layout || j.layout || 'theme';
  return engine.render(tpl('layout/' + l), {}, { globals: { ...globals, content_for_layout: out } });
}
export async function renderSectionById(id, name, globals) {
  if (id.startsWith('sections--1__')) {
    for (const g of ['header-group', 'footer-group']) {
      const j = jsonc(rd(`sections/${g}.json`));
      const d = j.sections[id.slice(13)];
      if (d) return renderSection(id, d, globals, null, g);
    }
  }
  const j = template(name);
  const key = id.replace(/^template--1__/, '');
  if (j.sections[key]) {
    return renderSection(id, j.sections[key], globals, null, 'template');
  }
  if (src.get('sections/' + id)) return renderSection(id, { type: id, settings: {} }, globals, null, 'static');
  return null;
}
// filters
const F = (n, f) => engine.registerFilter(n, f);
const kwargs = (a) => {
  const o = {};
  for (const x of a) if (Array.isArray(x) && x.length === 2 && typeof x[0] === 'string') o[x[0]] = x[1];
  return o;
};
const look = (o, k) => k.split('.').reduce((a, x) => a?.[x], o);
const esc = (s) =>
  String(s ?? '')
    .replace(/&(?!(?:#?\w+);)/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
export const missingT = new Map();
F('t', function (key, ...a) {
  const o = kwargs(a);
  const lang = this.context.globals.request?.locale?.iso_code || 'de';
  let v = look(lang === 'de' ? de : en, key);
  if (v === undefined) {
    missingT.set(key, 1);
    v = look(en, key);
    if (v === undefined) return `Translation missing: ${lang}.${key}`;
  }
  if (typeof v === 'object') {
    const c = Number(o.count);
    v = v[c === 0 && v.zero ? 'zero' : c === 1 ? 'one' : 'other'] ?? '';
  }
  const html = /_html$/.test(key);
  return v.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k) => (html ? (o[k] ?? '') : esc(o[k])));
});
F('escape', (v) =>
  v == null
    ? ''
    : String(v)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')
);
F('asset_url', (v) => `/cdn/assets/${v}`);
F('inline_asset_content', (v) => {
  try {
    return rd('assets/' + v);
  } catch {
    note('no asset ' + v);
    return '';
  }
});
F('stylesheet_tag', (v, ...a) => `<link href="${v}" rel="stylesheet" type="text/css" media="all" />`);
F('preload_tag', (v, ...a) => {
  const k = kwargs(a);
  return `<link rel="preload" href="${v}" as="${k.as}"${k.type ? ` type="${k.type}"` : ''}${k.crossorigin ? ` crossorigin="${k.crossorigin}"` : ''}>`;
});
const cents = (n) => (Number(n || 0) / 100).toFixed(2);
const deFmt = (n) =>
  cents(n)
    .replace('.', ',')
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
F('money', (v) => `€${deFmt(v)}`);
F('money_with_currency', (v) => `€${deFmt(v)} EUR`);
F('money_without_currency', (v) => deFmt(v));
F('money_without_trailing_zeros', (v) => `€${deFmt(v).replace(/,00$/, '')}`);
F('unit_price_with_measurement', (v) => deFmt(v));
const imgOf = (v) => v?.preview_image || v?.featured_image || v?.image || v;
F('image_url', (v, ...a) => {
  const k = kwargs(a);
  const i = imgOf(v);
  if (!i || !i.src) {
    return '';
  }
  const ar = i.width / i.height;
  let w = k.width || (k.height ? Math.round(k.height * ar) : i.width);
  if (k.width && k.height && k.crop) return `${i.src}?width=${k.width}&height=${k.height}&crop=${k.crop}`;
  w = Math.min(w, i.width);
  return `${i.src}?width=${w}`;
});
F('image_tag', (url, ...a) => {
  if (!url) return '';
  const k = kwargs(a);
  const u = new URL(url, 'http://x');
  const p = u.pathname;
  const img = W.byPath(p);
  const w = +u.searchParams.get('width') || img.width;
  const h = u.searchParams.get('height') || Math.round((w * img.height) / img.width);
  const ws = k.widths
    ? String(k.widths)
        .split(',')
        .map((x) => parseInt(x))
        .filter((x) => x <= img.width)
    : [352, 832, 1200, 1920].filter((x) => x <= w);
  if (k.widths === undefined && !ws.includes(w)) ws.push(w);
  const s = k.srcset === null ? '' : ` srcset="${ws.map((x) => `${p}?width=${x} ${x}w`).join(', ')}"`;
  let o = `<img src="${url}" alt="${esc(k.alt ?? img.alt)}"${ws.length ? s : ''}`;
  const W2 = k.width !== undefined ? k.width : w,
    H2 = k.height !== undefined ? k.height : h;
  if (W2 !== null) o += ` width="${W2}"`;
  if (H2 !== null) o += ` height="${H2}"`;
  for (const q in k)
    if (!['widths', 'alt', 'width', 'height', 'preload', 'srcset'].includes(q) && k[q] != null && k[q] !== '')
      o += ` ${q}="${k[q]}"`;
  return o + '>';
});
F(
  'placeholder_svg_tag',
  (v, c) =>
    `<svg class="${typeof c === 'string' ? c : ''}" viewBox="0 0 525 525" xmlns="http://www.w3.org/2000/svg" data-placeholder="${v}"><rect width="525" height="525" fill="#e6e6e6"/><path d="M150 350l80-110 60 70 40-50 70 90z" fill="#bbb"/></svg>`
);
F('font_modify', (f, p, v) => {
  if (!f) return null;
  if (p === 'weight')
    return {
      ...f,
      weight:
        v === 'bold' ? 700 : v === 'bolder' ? Math.min(900, f.weight + 300) : /^[+-]/.test(v) ? f.weight + +v : +v,
    };
  return { ...f, style: v };
});
F('font_face', (f, ...a) => {
  if (!f) return '';
  const slug = f.family.toLowerCase().replace(/ /g, '-');
  return `@font-face{font-family:"${f.family}";font-weight:${f.weight};font-style:${f.style};font-display:swap;src:url("/cdn/fonts/${slug}/${slug}-latin-${f.weight}-${f.style}.woff2") format("woff2")}`;
});
F('color_brightness', (v) => {
  const c = toColor(v);
  if (!(c instanceof Color)) {
    return 255;
  }
  return +((c.red * 299 + c.green * 587 + c.blue * 114) / 1000).toFixed(2);
});
const adj = (v, d) => {
  const c = toColor(v);
  if (!(c instanceof Color)) return v;
  const f = (x) =>
    Math.max(0, Math.min(255, Math.round(x + d * 2.55)))
      .toString(16)
      .padStart(2, '0');
  return new Color('#' + f(c.red) + f(c.green) + f(c.blue));
};
F('color_lighten', (v, a) => adj(v, a));
F('color_darken', (v, a) => adj(v, -a));
F('color_contrast', (a, b) => {
  const L = (c) => {
    c = toColor(c);
    const f = (x) => {
      x /= 255;
      return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * f(c.red) + 0.7152 * f(c.green) + 0.0722 * f(c.blue);
  };
  const x = L(a),
    y = L(b);
  return +((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(1);
});
F('color_modify', (v, p, x) => {
  const c = toColor(v);
  return p === 'alpha' ? `rgba(${c.red}, ${c.green}, ${c.blue}, ${x})` : v;
});
F('handleize', (v) =>
  String(v ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
);
F('handle', (v) => engine.filters.handleize(v));
F('md5', (v) => crypto.createHash('md5').update(String(v)).digest('hex'));
F(
  'payment_type_svg_tag',
  (t, ...a) =>
    `<svg class="${kwargs(a).class || ''}" viewBox="0 0 38 24" width="38" height="24" role="img" aria-label="${t}"><rect width="38" height="24" rx="3" fill="#fff" stroke="#ccc"/><text x="19" y="15" font-size="7" text-anchor="middle">${t}</text></svg>`
);
F(
  'payment_button',
  () =>
    `<div data-shopify="payment-button" class="shopify-payment-button"><button type="button" class="shopify-payment-button__button shopify-payment-button__button--unbranded">Jetzt kaufen</button></div>`
);
F('payment_terms', () => '');
F('structured_data', (v) =>
  JSON.stringify({ '@context': 'http://schema.org/', '@type': v?.variants ? 'ProductGroup' : 'Thing', name: v?.title })
);
F('standard_event_data', (v) => '{}');
F('applicable_disclosures', () => []);
F('line_items_for', (c, x) => (c?.items || []).filter((i) => i.variant_id === x?.id || i.product_id === x?.id));
F('item_count_for_variant', (c, id) =>
  (c?.items || []).filter((i) => i.variant_id === id).reduce((a, i) => a + i.quantity, 0)
);
F('url_for_vendor', (v) => `/collections/vendors?q=${encodeURIComponent(v)}`);
F('link_to', (t, u) => `<a href="${u}">${t}</a>`);
F('default_errors', () => '');
F('default_pagination', () => '');
F('login_button', () => '');
F('format_address', () => '');
F('metafield_tag', (v) => String(v?.value ?? v ?? ''));
F('video_tag', () => '');
F('external_video_tag', () => '');
F('external_video_url', () => '');
F('model_viewer_tag', () => '');
F('time_tag', (v) => `<time>${v}</time>`);
F('weight_with_unit', (v) => v);
F('highlight', (v) => v);
F('json', (v) => {
  const seen = [];
  const f = (x, d) => {
    if (x === undefined) return null;
    if (x === null || typeof x !== 'object') return x;
    if (x instanceof Drop) return x.valueOf();
    if (seen.includes(x) || d > 5) return undefined;
    seen.push(x);
    const o = Array.isArray(x)
      ? x.map((y) => f(y, d + 1) ?? null)
      : Object.fromEntries(
          Object.entries(x)
            .filter(([k, y]) => !k.startsWith('__') && typeof y !== 'function' && k !== 'product' && k !== 'metafields')
            .map(([k, y]) => [k, f(y, d + 1)])
        );
    seen.pop();
    return o;
  };
  return JSON.stringify(f(v, 0));
});
F('sum', (a, p) => (a || []).reduce((s, x) => s + Number(p ? x[p] : x || 0), 0));
F('border', (v) => v);
F('text', (v) => v);
