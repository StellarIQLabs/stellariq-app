import { StellarIQClient } from '@stellariq/sdk';

const client = new StellarIQClient({
  baseUrl: process.env.STELLARIQ_BASE_URL ?? 'https://stellariq-api-p1hz.onrender.com',
  apiKey: process.env.STELLARIQ_API_KEY,
});

const status = await client.ready();
console.log('API ready:', status);
