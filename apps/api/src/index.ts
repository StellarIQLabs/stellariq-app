import 'dotenv/config';
import { loadEnv } from './env.js';
import { buildApp } from './app.js';

async function main(): Promise<void> {
  const env = loadEnv();
  const app = await buildApp({ env });
  await app.listen({ host: env.host, port: env.port });
}

main().catch((err: unknown) => {
  console.error(err);
  process.exitCode = 1;
});
