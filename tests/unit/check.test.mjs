import test from 'node:test';
import assert from 'node:assert/strict';
import { compare, countByKey } from '../../tools/check/static.mjs';

const finding = (file) => ({ tool: 'theme-check', rule: 'MissingTemplate', file, line: 1, message: '' });

test('zählt Befunde je Werkzeug, Regel und Datei', () => {
  assert.deepEqual(countByKey([finding('b.liquid'), finding('a.liquid'), finding('a.liquid')]), {
    'theme-check:MissingTemplate:a.liquid': 2,
    'theme-check:MissingTemplate:b.liquid': 1,
  });
});

test('ein neuer Befund wird nicht durch einen behobenen ausgeglichen', () => {
  const { worse, better } = compare({ a: 2, b: 1 }, { a: 1, c: 1 });
  assert.deepEqual(worse, [{ key: 'c', before: 0, now: 1 }]);
  assert.deepEqual(better.map((x) => x.key).sort(), ['a', 'b']);
});
