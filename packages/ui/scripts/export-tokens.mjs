import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { colors, radii, fontFamily, shadows } from '../dist/tokens.js';

const here = dirname(fileURLToPath(import.meta.url));
const outPath = join(here, '..', 'dist', 'tokens.json');

writeFileSync(
  outPath,
  JSON.stringify({ colors, radii, fontFamily, shadows }, null, 2) + '\n',
  'utf8',
);
