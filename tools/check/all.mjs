/** Führt alle Prüfungen gleichzeitig aus und zeigt ihre Ausgaben nacheinander. Endet mit 1, wenn eine fehlschlägt. */
import { spawn } from 'node:child_process';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../..');
const TASKS = {
  'Statische Prüfung': ['tools/check/static.mjs'],
  Skills: ['tools/skills/skills.mjs', 'verify'],
  'Unit- und Renderingtests': ['--test', '--test-reporter=spec', 'tests/unit/*.test.mjs'],
  Browsertests: ['--test', '--test-reporter=spec', 'tests/browser/*.test.mjs'],
};

const run = ([name, args]) =>
  new Promise((resolve) => {
    const start = Date.now();
    let output = '';
    const child = spawn(process.execPath, args, { cwd: ROOT, env: { ...process.env, FORCE_COLOR: '0' } });
    child.stdout.on('data', (d) => (output += d));
    child.stderr.on('data', (d) => (output += d));
    child.on('close', (code) => {
      const seconds = ((Date.now() - start) / 1000).toFixed(1);
      console.log(`\n=== ${name}: ${code === 0 ? 'bestanden' : 'FEHLGESCHLAGEN'} (${seconds} s)\n${output.trim()}`);
      resolve([name, code]);
    });
  });

const results = await Promise.all(Object.entries(TASKS).map(run));
const failed = results.filter(([, code]) => code !== 0).map(([name]) => name);
console.log(failed.length ? `\nFehlgeschlagen: ${failed.join(', ')}` : '\nAlle Prüfungen bestanden.');
process.exitCode = failed.length ? 1 : 0;
