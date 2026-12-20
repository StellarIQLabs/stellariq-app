import { StellarIQClient } from '@stellariq/sdk';

const client = new StellarIQClient({
  baseUrl: process.env.STELLARIQ_BASE_URL ?? 'https://stellariq-api-p1hz.onrender.com',
  apiKey: process.env.STELLARIQ_API_KEY,
});

const stats = await client.getDonationStats();
console.log('Donation stats:', stats);

const recent = await client.listRecentDonations({ page: 1, limit: 5 });
console.log('Recent donations:', recent.data);
