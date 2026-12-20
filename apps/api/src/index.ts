import 'dotenv/config';
import { loadEnv } from './env.js';
import { buildApp } from './app.js';
import { registerShutdownSignals } from './shutdown.js';

async function main(): Promise<void> {
  const env = loadEnv();
  const app = await buildApp({ env });
  registerShutdownSignals(app);
  await app.listen({ host: env.host, port: env.port });
}

main().catch((err: unknown) => {
  console.error(err);
  process.exitCode = 1;
});
