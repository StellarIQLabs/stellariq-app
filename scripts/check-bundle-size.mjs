#!/usr/bin/env node
/**
 * Fails when the home page's first load JavaScript grows past a budget.
 *
 * Reads the manifests `next build` writes to `apps/web/.next` and adds up the
 * gzipped size of every script the browser downloads to render `/`: the
 * shared runtime chunks, the root layout and the page itself. This is the
 * "First Load JS" column of the `next build` output plus the root layout
 * chunk, which Next leaves out of that column but every visitor downloads.
 *
 * Usage (after `pnpm -r build`):
 *   node scripts/check-bundle-size.mjs
 *   node scripts/check-bundle-size.mjs --dir apps/web/.next
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

/**
 * Budget for the home page's first load JS, in kilobytes (1 kB = 1000 bytes,
 * gzipped, as `next build` reports it). Set from the measured size when the
 * check was added (223.6 kB) plus 10 percent of headroom. If a change has to
 * go over it, raise it here in the same pull request and say why.
 */
const HOME_FIRST_LOAD_BUDGET_KB = 246;

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dirArg = process.argv.indexOf('--dir');
const nextDir =
  dirArg !== -1 && process.argv[dirArg + 1]
    ? resolve(process.argv[dirArg + 1])
    : join(root, 'apps/web/.next');

function readJson(file) {
  const path = join(nextDir, file);
  if (!existsSync(path)) {
    console.error(`Missing ${path}. Run \`pnpm -r build\` before checking the bundle size.`);
    process.exit(1);
  }
  return JSON.parse(readFileSync(path, 'utf8'));
}

const buildManifest = readJson('build-manifest.json');
const appBuildManifest = readJson('app-build-manifest.json');

const pageFiles = appBuildManifest.pages?.['/page'];
if (!pageFiles) {
  console.error('The home page (/page) is not in app-build-manifest.json.');
  process.exit(1);
}

// Polyfills load only in browsers without module support, so Next leaves
// them out of the first load figure as well.
const files = new Set(
  [
    ...(buildManifest.rootMainFiles ?? []),
    ...(appBuildManifest.pages['/layout'] ?? []),
    ...pageFiles,
  ].filter((file) => file.endsWith('.js')),
);

let totalBytes = 0;
for (const file of files) {
  totalBytes += gzipSync(readFileSync(join(nextDir, file)), { level: 9 }).length;
}

const totalKb = totalBytes / 1000;
const summary = `Home page first load JS: ${totalKb.toFixed(1)} kB (budget ${HOME_FIRST_LOAD_BUDGET_KB} kB, ${files.size} files)`;

if (totalKb > HOME_FIRST_LOAD_BUDGET_KB) {
  console.error(
    `${summary}\nOver budget by ${(totalKb - HOME_FIRST_LOAD_BUDGET_KB).toFixed(1)} kB.`,
  );
  process.exit(1);
}
console.log(summary);
