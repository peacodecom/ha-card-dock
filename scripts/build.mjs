import { readFile, mkdir, copyFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { build, context } from 'esbuild';

const root = fileURLToPath(new URL('../', import.meta.url));
const pkg = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
const license = await readFile(path.join(root, 'LICENSE'), 'utf8');
if (process.env.RELEASE_TAG && process.env.RELEASE_TAG !== `v${pkg.version}`) {
  throw new Error('Release tag must match the package version');
}
const outdir = path.join(root, 'dist');
await mkdir(outdir, { recursive: true });
const options = {
  absWorkingDir: root,
  entryPoints: ['src/ha-card-dock.js'],
  outfile: 'dist/ha-card-dock.js',
  bundle: true,
  format: 'iife',
  target: ['chrome120', 'firefox121', 'safari17.2'],
  define: { __VERSION__: JSON.stringify(pkg.version) },
  banner: { js: `/*! HA Card Dock v${pkg.version} | Published by peacode (https://peacode.com)\n${license.replaceAll('*/', '* /')}*/` },
};
async function assets() {
  await copyFile(path.join(root, 'LICENSE'), path.join(outdir, 'LICENSE'));
  const hashes = await Promise.all(['ha-card-dock.js', 'LICENSE'].map(async (filename) => {
    const hash = createHash('sha256').update(await readFile(path.join(outdir, filename))).digest('hex');
    return `${hash}  ${filename}\n`;
  }));
  await writeFile(path.join(outdir, 'SHA256SUMS.txt'), hashes.join(''));
}
if (process.argv.includes('--watch')) {
  const ctx = await context({ ...options, plugins: [{ name: 'release-assets', setup(api) {
    api.onEnd(async (result) => { if (!result.errors.length) await assets(); });
  } }] });
  await ctx.watch();
  console.log('Watching source files; distribution is written to dist/.');
} else {
  await build(options);
  await assets();
  console.log(`Built HA Card Dock v${pkg.version}`);
}
