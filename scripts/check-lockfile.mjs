#!/usr/bin/env node
/**
 * Guard the pnpm lockfile against supply-chain risks.
 *
 * Fails (exit code 1) when `pnpm-lock.yaml` resolves a dependency from a
 * non-registry source — a git repository or a tarball/remote URL — or when a
 * package that runs install scripts is introduced.
 *
 * Intentionally dependency-free: it only uses the Node.js standard library so
 * it can run before `pnpm install` without pulling anything from the registry.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import process from 'node:process';

const here = dirname(fileURLToPath(import.meta.url));
const lockfilePath = join(here, '..', 'pnpm-lock.yaml');

let lockfile;
try {
  lockfile = readFileSync(lockfilePath, 'utf8');
} catch (error) {
  console.error(`check-lockfile: cannot read ${lockfilePath}: ${error.message}`);
  process.exit(1);
}

// Registry dependencies resolve to a `name@version` key plus an integrity hash.
// Anything that points at git or an arbitrary URL is not a registry source.
const nonRegistrySources = [
  { label: 'tarball URL', pattern: /(?:^|[{,]\s*)tarball:\s*\S/ },
  { label: 'git repository', pattern: /(?:^|[{,]\s*)repo:\s*\S/ },
  { label: 'git URL', pattern: /\bgit\+(?:ssh|https?|file):\/\// },
  { label: 'git URL', pattern: /\bgit:\/\// },
  { label: 'git host shorthand', pattern: /(?:^|[\s'"}@])(?:github|gitlab|bitbucket):\S/ },
  { label: 'remote URL', pattern: /\b(?:https?|ssh):\/\/\S/ },
];

// pnpm marks packages that need to run install scripts (preinstall / install /
// postinstall) with `requiresBuild: true` in the lockfile.
const runsInstallScripts = /^\s*requiresBuild:\s*true\b/;

const violations = [];
const lines = lockfile.split(/\r?\n/);

for (let index = 0; index < lines.length; index += 1) {
  const line = lines[index];

  // `deprecated:` values are free-form messages from the registry and may
  // legitimately contain URLs (e.g. links to a package's documentation).
  if (/^\s*deprecated:/.test(line)) continue;

  if (runsInstallScripts.test(line)) {
    violations.push({ line: index + 1, label: 'install scripts', text: line.trim() });
    continue;
  }

  for (const { label, pattern } of nonRegistrySources) {
    if (pattern.test(line)) {
      violations.push({ line: index + 1, label, text: line.trim() });
      break;
    }
  }
}

if (violations.length === 0) {
  console.log(
    'check-lockfile: ok — pnpm-lock.yaml only uses registry sources and no install scripts.',
  );
  process.exit(0);
}

console.error('check-lockfile: refusing unsafe entries in pnpm-lock.yaml:\n');
for (const { line, label, text } of violations) {
  console.error(`  pnpm-lock.yaml:${line}: ${label}`);
  console.error(`    ${text}`);
}
console.error(`\nFound ${violations.length} unsafe entry(ies).`);
console.error('Dependencies must come from the npm registry and must not run install scripts.');
console.error('If this is intentional, a maintainer must review it before it can be merged.');
process.exit(1);
