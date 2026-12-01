import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { Script } from 'node:vm';

const file = (name) => new URL(`../${name}`, import.meta.url);
const pkg = JSON.parse(await readFile(file('package.json'), 'utf8'));
const hacs = JSON.parse(await readFile(file('hacs.json'), 'utf8'));
assert.equal(hacs.filename, 'ha-card-dock.js');
const bundle = await readFile(file(`dist/${hacs.filename}`), 'utf8');
assert.ok(bundle.includes(`HA Card Dock v${pkg.version}`));
assert.ok(bundle.includes(`"${pkg.version}"`));
assert.ok(bundle.includes('MIT License'));
new Script(bundle); // A release must be a self-contained browser script, not source ESM.
const sums = (await readFile(file('dist/SHA256SUMS.txt'), 'utf8')).trim().split('\n');
assert.equal(sums.length, 2);
for (const line of sums) {
  const [, expected, name] = /^([a-f0-9]{64}) {2}([\w.-]+)$/.exec(line) || [];
  assert.ok(name);
  const actual = createHash('sha256').update(await readFile(file(`dist/${name}`))).digest('hex');
  assert.equal(actual, expected);
}
assert.equal(await readFile(file('dist/LICENSE'), 'utf8'), await readFile(file('LICENSE'), 'utf8'));
console.log(`Release package v${pkg.version}: version, syntax, license and checksums verified.`);
