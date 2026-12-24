import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { optimize } from '../../tools/images/optimize.mjs';

let dir, out;
before(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), 'images-'));
  out = path.join(dir, 'out');
});
after(() => fs.rm(dir, { recursive: true }));

const noise = (width, height, channels = 3) =>
  sharp({
    create: { width, height, channels, background: '#334455', noise: { type: 'gaussian', mean: 128, sigma: 20 } },
  });

test('dreht, verkleinert, entfernt EXIF und lässt das Original unverändert', async () => {
  const file = path.join(dir, 'cover.jpg');
  await noise(3200, 1600).jpeg({ quality: 98 }).withMetadata({ orientation: 6 }).toFile(file);
  const original = await fs.readFile(file);
  const r = await optimize(file, { out, max: 1000 });
  assert.equal(r.status, 'geschrieben');
  const meta = await sharp(r.target).metadata();
  assert.deepEqual([meta.width, meta.height, meta.format], [500, 1000, 'webp']);
  assert.equal(meta.exif, undefined);
  assert.ok(original.equals(await fs.readFile(file)));
});

test('komprimiert ein bereits kleines Bild nicht erneut', async () => {
  const file = path.join(dir, 'klein.webp');
  await noise(800, 800).webp({ quality: 40 }).toFile(file);
  assert.equal((await optimize(file, { out })).status, 'übersprungen');
  await assert.rejects(fs.access(path.join(out, 'klein.webp')));
});

test('behält Transparenz und überschreibt kein vorhandenes Ergebnis', async () => {
  const file = path.join(dir, 'frei.png');
  await sharp({ create: { width: 900, height: 900, channels: 4, background: { r: 200, g: 0, b: 0, alpha: 0.4 } } })
    .png({ compressionLevel: 0 })
    .toFile(file);
  const r = await optimize(file, { out });
  assert.equal((await sharp(r.target).stats()).isOpaque, false);
  await assert.rejects(optimize(file, { out }), { code: 'EEXIST' });
});

test('verarbeitet keine Bilder mit KI-Kennzeichnung', async () => {
  const file = path.join(dir, 'ki.jpg');
  const xmp = '<x:xmpmeta xmlns:x="adobe:ns:meta/"><Iptc4xmpExt:DigitalSourceType/></x:xmpmeta>';
  await noise(600, 600).jpeg().withXmp(xmp).toFile(file);
  await assert.rejects(optimize(file, { out }), /KI-Kennzeichnung/);
});
