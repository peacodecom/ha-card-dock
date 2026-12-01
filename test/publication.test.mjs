import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { parseDocument } from 'yaml';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = (name) => readFile(path.join(root, name), 'utf8');
async function files(dir) {
  const result = [];
  for (const entry of await readdir(path.join(root, dir), { withFileTypes: true })) {
    const name = path.join(dir, entry.name);
    result.push(...entry.isDirectory() ? await files(name) : [name]);
  }
  return result;
}

test('public package metadata and release notes match the repository and version', async () => {
  const pkg = JSON.parse(await read('package.json'));
  assert.match(pkg.version, /^\d+\.\d+\.\d+(?:-[a-z0-9.-]+)?$/);
  assert.equal(pkg.license, 'MIT');
  assert.equal(pkg.repository.url, 'https://github.com/peacodecom/ha-card-dock.git');
  assert.equal(pkg.bugs.url, 'https://github.com/peacodecom/ha-card-dock/issues');
  assert.equal(JSON.parse(await read('hacs.json')).filename, `${pkg.name}.js`);
  assert.match(await read('LICENSE'), /MIT License/);
  await access(path.join(root, `docs/releases/v${pkg.version}.md`));
});

test('Actions check releases at their tag with minimal permissions and immutable assets', async () => {
  const ciDoc = parseDocument(await read('.github/workflows/ci.yml'));
  const releaseDoc = parseDocument(await read('.github/workflows/release.yml'));
  assert.deepEqual(ciDoc.errors, []);
  assert.deepEqual(releaseDoc.errors, []);
  const ci = ciDoc.toJS();
  const release = releaseDoc.toJS();
  assert.equal(ci.permissions.contents, 'read');
  assert.equal(release.permissions.contents, 'read');
  assert.equal(release.jobs.release.permissions.contents, 'write');
  assert.ok(release.on.push.tags.includes('v[0-9]*'));
  const steps = release.jobs.release.steps;
  assert.equal(steps.find((step) => step.uses?.startsWith('actions/checkout@')).with.ref,
    '${{ github.event.release.tag_name || github.ref }}');
  assert.equal(steps.find((step) => step.run === 'npm run check').env.RELEASE_TAG,
    '${{ github.event.release.tag_name || github.ref_name }}');
  const upload = steps.find((step) => step.name === 'Upload release assets').run;
  assert.match(upload, /cmp -s/);
  assert.doesNotMatch(upload, /--clobber/);
  for (const workflow of [ci, release]) {
    for (const job of Object.values(workflow.jobs)) {
      for (const step of job.steps.filter((step) => step.uses)) {
        assert.match(step.uses, /@[a-f0-9]{40}$/);
        if (step.uses.startsWith('actions/checkout@')) assert.equal(step.with['persist-credentials'], false);
      }
    }
  }
});

test('build rejects a tag that does not match the package version', async () => {
  const pkg = JSON.parse(await read('package.json'));
  const result = spawnSync(process.execPath, ['scripts/build.mjs'], {
    cwd: root, encoding: 'utf8', env: { ...process.env, RELEASE_TAG: `v${pkg.version}-mismatch` },
  });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Release tag must match the package version/);
});

test('public docs resolve links, images and YAML examples', async () => {
  for (const name of ['README.md', 'CONTRIBUTING.md', 'SECURITY.md', 'AUTHORS.md', 'CHANGELOG.md',
    ...(await files('docs')).filter((file) => file.endsWith('.md'))]) {
    const text = await read(name);
    for (const [, target] of [...text.matchAll(/\[[^\]]*\]\(([^)]+)\)/g),
      ...text.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/g)]) {
      if (/^(https?:|#|mailto:)/.test(target)) continue;
      await access(path.resolve(root, path.dirname(name), decodeURI(target.split('#')[0])));
    }
    for (const [, example] of text.matchAll(/```yaml\n([\s\S]*?)```/g)) {
      assert.deepEqual(parseDocument(example).errors, [], name);
    }
  }
  for (const name of (await files('docs/examples')).filter((file) => file.endsWith('.yaml'))) {
    const doc = parseDocument(await read(name));
    assert.deepEqual(doc.errors, []);
    assert.equal(doc.toJS().type, 'custom:ha-card-dock');
  }
});

test('public source, scripts and docs contain no installation-specific paths or helpers', async () => {
  const names = ['README.md', 'CONTRIBUTING.md', 'SECURITY.md',
    ...await files('src'), ...await files('scripts'), ...await files('docs')];
  for (const name of names.filter((name) => /\.(?:md|js|mjs|yaml)$/.test(name))) {
    const text = await read(name);
    assert.doesNotMatch(text, /\/config(?:\/|['"\s])|\/tmp\/|\/data\/|SUPERVISOR_TOKEN|supervisor\/core|dashboard-home-dock-test|sensor\.dock_room_|light\.area_|sensor\.hwr_/i, name);
  }
});

test('screenshots and logo contain no embedded text, timestamp or EXIF metadata', async () => {
  for (const name of ['logo.png', 'screenshot.png']) {
    const bytes = await readFile(path.join(root, name));
    let offset = 8;
    while (offset + 12 <= bytes.length) {
      const size = bytes.readUInt32BE(offset);
      const type = bytes.toString('ascii', offset + 4, offset + 8);
      assert.ok(!['tEXt', 'zTXt', 'iTXt', 'eXIf', 'tIME'].includes(type), `${name}: ${type}`);
      offset += size + 12;
    }
    assert.equal(offset, bytes.length);
  }
  const bytes = await readFile(path.join(root, 'mobilescreenshot.jpg'));
  let offset = 2;
  while (offset + 4 < bytes.length) {
    assert.equal(bytes[offset++], 255);
    let marker = bytes[offset++];
    while (marker === 255) marker = bytes[offset++];
    if (marker === 218 || marker === 217) break;
    if (marker === 1 || (marker >= 208 && marker <= 215)) continue;
    const size = bytes.readUInt16BE(offset);
    assert.ok(![225, 237, 254].includes(marker), `JPEG metadata marker ${marker}`);
    offset += size;
  }
});
