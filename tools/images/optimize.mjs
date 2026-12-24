/**
 * Bereitet Produktbilder für den Upload in Shopify vor. Originale bleiben unverändert.
 *
 *   npm run images -- <Ordner oder Dateien> [--out reports/images] [--max 2400] [--quality 82]
 *
 * Shopify liefert WebP und AVIF in passenden Größen selbst aus. Deshalb entsteht hier nur eine saubere Quelldatei:
 * richtige Ausrichtung, sRGB, begrenzte Kantenlänge, ohne EXIF- und Standortdaten. Ist das Ergebnis nicht mindestens
 * 5 % kleiner und das Bild schon passend, wird es übersprungen statt erneut komprimiert.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import sharp from 'sharp';

const TYPES = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.tif', '.tiff']);
const MIN_SAVING = 0.05;

async function collect(inputs) {
  const files = [];
  for (const input of inputs) {
    const stat = await fs.stat(input);
    const candidates = stat.isDirectory()
      ? (await fs.readdir(input, { recursive: true })).map((f) => path.join(input, f))
      : [input];
    files.push(...candidates.filter((f) => TYPES.has(path.extname(f).toLowerCase())));
  }
  return files.sort();
}

export async function optimize(file, { out, max = 2400, quality = 82 }) {
  const source = await fs.readFile(file);
  // Google verlangt, dass KI-Bilder ihre Kennzeichnung behalten. Dieses Werkzeug entfernt Metadaten.
  if (source.includes('DigitalSourceType'))
    throw new Error('enthält eine KI-Kennzeichnung, bitte unverändert hochladen');
  const meta = await sharp(source).metadata();
  const rotated = (meta.orientation ?? 1) > 1;
  const resize = Math.max(meta.width, meta.height) > max;
  const unsuitable = rotated || resize || !!meta.exif || !['jpeg', 'png', 'webp'].includes(meta.format);
  const image = sharp(source)
    .rotate()
    .resize({ width: max, height: max, fit: 'inside', withoutEnlargement: true })
    .toColourspace('srgb');
  // Freigestellte Bilder bleiben verlustfrei transparent, Fotos und Cover werden WebP mit hoher Qualität.
  const transparent = meta.hasAlpha && !(await sharp(source).stats()).isOpaque;
  const result = await image
    .webp(transparent ? { quality, alphaQuality: 100 } : { quality, smartSubsample: true })
    .toBuffer({ resolveWithObject: true });

  const row = {
    file,
    before: source.length,
    after: result.data.length,
    width: result.info.width,
    height: result.info.height,
  };
  if (!unsuitable && result.data.length > source.length * (1 - MIN_SAVING)) return { ...row, status: 'übersprungen' };

  const target = path.join(out, `${path.parse(file).name}.webp`);
  if (path.resolve(target) === path.resolve(file)) throw new Error(`${file}: Zielordner enthält das Original`);
  await fs.mkdir(out, { recursive: true });
  // `wx` verhindert, dass zwei gleichnamige Bilder oder ein früheres Ergebnis überschrieben werden.
  await fs.writeFile(target, result.data, { flag: 'wx' });
  return { ...row, status: 'geschrieben', target };
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      out: { type: 'string', default: 'reports/images' },
      max: { type: 'string', default: '2400' },
      quality: { type: 'string', default: '82' },
    },
  });
  if (!positionals.length) throw new Error('Bitte Bilddateien oder einen Ordner angeben.');
  const files = await collect(positionals);
  const kb = (n) => `${Math.round(n / 1024)} KB`;
  let failed = 0;
  for (const file of files) {
    try {
      const r = await optimize(file, { out: values.out, max: Number(values.max), quality: Number(values.quality) });
      console.log(`${r.status}: ${file} ${kb(r.before)} → ${kb(r.after)}, ${r.width}×${r.height}`);
    } catch (error) {
      failed++;
      console.error(`Fehler: ${file}: ${error.code === 'EEXIST' ? 'Ziel existiert bereits' : error.message}`);
    }
  }
  if (!files.length || failed) process.exitCode = 1;
}

if (process.argv[1] === import.meta.filename) await main();
