#!/usr/bin/env node
/**
 * Packs @stellariq/sdk into a tarball, installs it into a temporary consumer
 * directory, and type-checks a TypeScript import against its declarations (#77).
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const sdkRoot = path.resolve(import.meta.dirname, '..');
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'stellariq-sdk-consumer-'));

try {
  execFileSync('pnpm', ['build'], { cwd: sdkRoot, stdio: 'inherit' });
  const tgz = execFileSync('npm', ['pack', '--pack-destination', tmpDir], {
    cwd: sdkRoot,
    encoding: 'utf8',
  })
    .trim()
    .split('\n')
    .pop();

  fs.writeFileSync(
    path.join(tmpDir, 'package.json'),
    JSON.stringify({ name: 'sdk-consumer-check', private: true, type: 'module' }, null, 2),
  );
  execFileSync('npm', ['install', '--no-audit', '--no-fund', path.join(tmpDir, tgz)], {
    cwd: tmpDir,
    stdio: 'inherit',
  });

  fs.writeFileSync(
    path.join(tmpDir, 'consumer.ts'),
    [
      "import { StellarIQClient, isStellarIQError, buildDonateArgs } from '@stellariq/sdk';",
      "const client = new StellarIQClient({ baseUrl: 'https://example.test' });",
      'void client;',
      'void isStellarIQError;',
      'void buildDonateArgs;',
    ].join('\n'),
  );

  execFileSync(
    'npx',
    ['tsc', '--noEmit', '--moduleResolution', 'bundler', '--module', 'esnext', '--target', 'es2022', 'consumer.ts'],
    { cwd: tmpDir, stdio: 'inherit' },
  );
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
