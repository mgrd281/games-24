/**
 * Statische Prüfung mit Rückschrittsperre.
 *
 *   node tools/check/static.mjs                    prüft gegen baseline.json
 *   node tools/check/static.mjs --update-baseline  übernimmt nur Verbesserungen
 *   … --accept-regressions                         übernimmt auch neue Befunde (nur mit Begründung im PR)
 *
 * Bestehende Befunde sind in baseline.json je Regel und Datei gezählt. Neue Befunde brechen die Prüfung ab,
 * behobene dürfen nicht zurückkehren.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { createRequire } from 'node:module';

const ROOT = path.resolve(import.meta.dirname, '../..');
const BASELINE = path.join(import.meta.dirname, 'baseline.json');
const require = createRequire(import.meta.url);
const flags = new Set(process.argv.slice(2));

async function themeCheck() {
  const { themeCheckRun } = require('@shopify/theme-check-node');
  const { offenses } = await themeCheckRun(ROOT, path.join(ROOT, '.theme-check.yml'));
  return offenses.map((o) => ({
    tool: 'theme-check',
    rule: o.check,
    file: path.relative(ROOT, new URL(o.uri).pathname),
    line: o.start.line + 1,
    message: o.message,
  }));
}

function typeCheck() {
  const tsc = path.join(path.dirname(require.resolve('typescript/package.json')), 'bin/tsc');
  const args = [tsc, '-p', 'assets/jsconfig.json', '--noEmit', '--pretty', 'false'];
  return new Promise((resolve, reject) => {
    execFile(process.execPath, args, { cwd: ROOT, maxBuffer: 1 << 26 }, (error, stdout, stderr) => {
      const found = [...stdout.matchAll(/^(.+?)\((\d+),\d+\): error (TS\d+): (.*)$/gm)].map((m) => ({
        tool: 'typescript',
        rule: m[3],
        file: m[1],
        line: Number(m[2]),
        message: m[4],
      }));
      if (error && !found.length) reject(new Error(`tsc ist abgebrochen:\n${stdout}${stderr}`));
      else resolve(found);
    });
  });
}

export const countByKey = (findings) => {
  const counts = {};
  for (const f of findings) {
    const key = `${f.tool}:${f.rule}:${f.file}`;
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return Object.fromEntries(Object.entries(counts).sort(([a], [b]) => a.localeCompare(b, 'en')));
};

export const compare = (baseline, current) => {
  const worse = [];
  const better = [];
  for (const key of new Set([...Object.keys(baseline), ...Object.keys(current)])) {
    const before = baseline[key] ?? 0;
    const now = current[key] ?? 0;
    if (now > before) worse.push({ key, before, now });
    if (now < before) better.push({ key, before, now });
  }
  return { worse, better };
};

async function main() {
  const [theme, types] = await Promise.all([themeCheck(), typeCheck()]);
  // TypeScript meldet bei Syntaxfehlern (TS1xxx) keine weiteren Befunde. Ein Vergleich wäre dann irreführend.
  const broken = types.filter((f) => /^TS1\d{3}$/.test(f.rule));
  if (broken.length) {
    for (const f of broken) console.error(`  SYNTAX    ${f.file}:${f.line} ${f.message}`);
    process.exitCode = 1;
    return;
  }
  const findings = [...theme, ...types];
  const current = countByKey(findings);
  const exists = fs.existsSync(BASELINE);
  const baseline = exists ? JSON.parse(fs.readFileSync(BASELINE, 'utf8')) : {};
  const { worse, better } = compare(baseline, current);
  const save = () => fs.writeFileSync(BASELINE, JSON.stringify(current, null, 2) + '\n');

  console.log(`${findings.length} bekannte und neue Befunde in ${Object.keys(current).length} Gruppen`);
  for (const b of better) console.log(`  besser    ${b.key}: ${b.before} → ${b.now}`);

  if (!exists || (worse.length && flags.has('--accept-regressions'))) {
    save();
    console.log(`baseline.json geschrieben (${worse.length} Gruppen mit mehr Befunden übernommen)`);
    return;
  }
  if (worse.length) {
    for (const w of worse) {
      console.error(`  NEU       ${w.key}: ${w.before} → ${w.now}`);
      const [tool, rule] = w.key.split(':');
      const file = w.key.slice(tool.length + rule.length + 2);
      for (const f of findings.filter((x) => x.tool === tool && x.rule === rule && x.file === file).slice(0, 5))
        console.error(`            ${f.file}:${f.line} ${f.message}`);
    }
    process.exitCode = 1;
    return;
  }
  if (better.length && flags.has('--update-baseline')) {
    save();
    console.log('baseline.json auf den besseren Stand gesetzt');
  } else if (better.length) {
    console.log('Bitte `npm run check:baseline` ausführen, damit die Verbesserung gesichert ist.');
  }
  console.log('Keine neuen Befunde.');
}

if (process.argv[1] === import.meta.filename) await main();
