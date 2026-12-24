/**
 * Verwaltet die Skills in .claude/skills.
 *
 *   npm run skills:install   lädt fremde Skills genau in der Version aus sources.json und schreibt lock.json
 *   npm run skills:verify    prüft Aufbau, Verweise und Prüfsummen aller Skills (Teil von `npm run check`)
 *
 * Neue Version: Unterschiede im Quellprojekt lesen, `commit` in sources.json ändern, installieren, `git diff` prüfen.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '../..');
const TARGET = path.join(ROOT, '.claude/skills');
const LOCK = path.join(import.meta.dirname, 'lock.json');
const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
/** Testfälle der Anbieter gehören nicht in die Arbeitsumgebung. */
const SKIPPED = new Set(['evals', 'tests', '.git']);
/** Pflichtabschnitte eigener Skills. */
export const SECTIONS = [
  'Purpose',
  'Activation Conditions',
  'Required Context',
  'Workflow',
  'Best Practices',
  'Common Mistakes',
  'Validation Rules',
  'Quality Checklist',
  'Acceptance Criteria',
  'Output Format',
  'Examples',
  'Failure Handling',
  'Verification Methods',
];

const listFiles = (dir) =>
  fs
    .readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => path.relative(dir, path.join(e.parentPath, e.name)).split(path.sep).join('/'))
    .sort();

const hashDir = (dir) => {
  const hash = createHash('sha256');
  for (const file of listFiles(dir))
    hash
      .update(file)
      .update('\0')
      .update(fs.readFileSync(path.join(dir, file)));
  return hash.digest('hex');
};

export function frontmatter(text) {
  const block = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1];
  if (!block) return null;
  const field = (name) => {
    const raw = block.match(new RegExp(`^${name}:[ \\t]*([\\s\\S]*?)(?=\\n[\\w-]+:|$(?![\\s\\S]))`, 'm'))?.[1];
    return raw
      ?.replace(/^[>|][-+]?\s*/, '')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/^(["'])([\s\S]*)\1$/, '$2');
  };
  return { name: field('name'), description: field('description') };
}

function install() {
  const lock = {};
  for (const source of readJson(path.join(import.meta.dirname, 'sources.json')).sources) {
    const checkout = fs.mkdtempSync(path.join(os.tmpdir(), 'skills-'));
    const git = (...args) => execFileSync('git', ['-C', checkout, ...args], { stdio: ['ignore', 'pipe', 'inherit'] });
    try {
      git('init', '-q');
      git('fetch', '-q', '--depth', '1', `https://github.com/${source.repo}`, source.commit);
      git('checkout', '-q', 'FETCH_HEAD');
      for (const name of source.skills) {
        const from = path.join(checkout, source.path, name);
        const to = path.join(TARGET, name);
        fs.rmSync(to, { recursive: true, force: true });
        fs.cpSync(from, to, { recursive: true, filter: (f) => !SKIPPED.has(path.basename(f)) });
        if (source.licenseFile && !listFiles(to).some((f) => /^licen[sc]e/i.test(f)))
          fs.copyFileSync(path.join(checkout, source.licenseFile), path.join(to, 'LICENSE'));
        lock[name] = {
          source: `https://github.com/${source.repo}/tree/${source.commit}/${source.path}/${name}`,
          license: source.license,
          sha256: hashDir(to),
        };
        console.log(`installiert: ${name} (${source.repo}@${source.commit.slice(0, 7)})`);
      }
    } finally {
      fs.rmSync(checkout, { recursive: true, force: true });
    }
  }
  fs.writeFileSync(LOCK, JSON.stringify(Object.fromEntries(Object.entries(lock).sort()), null, 2) + '\n');
}

export function verify(target = TARGET, lock = readJson(LOCK)) {
  const problems = [];
  const names = fs.readdirSync(target).filter((n) => fs.statSync(path.join(target, n)).isDirectory());
  let listing = 0;
  for (const name of new Set([...names, ...Object.keys(lock)])) {
    const dir = path.join(target, name);
    const file = path.join(dir, 'SKILL.md');
    const report = (message) => problems.push(`${name}: ${message}`);
    if (!fs.existsSync(file)) {
      report('SKILL.md fehlt');
      continue;
    }
    const text = fs.readFileSync(file, 'utf8');
    const meta = frontmatter(text);
    if (meta?.name !== name) report(`name ist "${meta?.name}"`);
    if (!meta?.description) report('description fehlt');
    else if (meta.description.length > 1024)
      report(`description hat ${meta.description.length} Zeichen (höchstens 1024)`);
    listing += (meta?.description?.length ?? 0) + name.length;

    if (lock[name]) {
      if (hashDir(dir) !== lock[name].sha256) report('Inhalt weicht von lock.json ab');
    } else {
      for (const section of SECTIONS)
        if (!new RegExp(`^## (Step-by-Step )?${section}$`, 'm').test(text)) report(`Abschnitt "${section}" fehlt`);
    }
    for (const f of listFiles(dir).filter((x) => x.endsWith('.md'))) {
      const content = fs.readFileSync(path.join(dir, f), 'utf8');
      // Unsichtbare Steuerzeichen können Anweisungen verstecken.
      if (/[\u200b\u202a-\u202e\u2060-\u2064\u{e0000}-\u{e007f}]/u.test(content))
        report(`${f} enthält unsichtbare Zeichen`);
      if (f !== 'SKILL.md') continue;
      for (const [, link] of content.replace(/```[\s\S]*?```/g, '').matchAll(/\]\((?!https?:|#|mailto:|\/)([^)#\s]+)/g))
        if (!fs.existsSync(path.join(dir, link))) report(`Verweis ${link} fehlt`);
    }
  }
  return { problems, count: names.length, own: names.filter((n) => !lock[n]), listing };
}

if (process.argv[1] === import.meta.filename) {
  if (process.argv[2] === 'install') install();
  const { problems, count, own, listing } = verify();
  console.log(`${count} Skills, davon eigene: ${own.join(', ') || 'keine'}`);
  console.log(`Beschreibungen im Kontext: ${listing} Zeichen, etwa ${Math.round(listing / 4)} Token`);
  for (const p of problems) console.error(`  ${p}`);
  if (problems.length) process.exitCode = 1;
}
