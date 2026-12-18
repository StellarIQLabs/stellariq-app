import { expect, test } from '@playwright/test';
import { injectAxe, checkA11y } from '@axe-core/playwright';

test('home shows StellarIQ Give campaigns', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Transparent giving on Stellar' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Open campaigns' })).toBeVisible();
  await expect(page.getByText('Raised on-chain')).toBeVisible();
});

test('primary navigation only offers campaigns', async ({ page }) => {
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Primary' }).first();
  await expect(nav.getByRole('link', { name: 'Campaigns', exact: true })).toBeVisible();
  for (const removed of ['Overview', 'Markets', 'Assets', 'Pools', 'Swap']) {
    await expect(nav.getByRole('link', { name: removed, exact: true })).toHaveCount(0);
  }
});

test('removed swap pages are not found', async ({ page }) => {
  const response = await page.goto('/swap');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('link', { name: 'Back to campaigns' })).toBeVisible();
});

test('receipt page shows the receipt amount and campaign link', async ({ page }) => {
  await page.goto('/receipts/1');
  await expect(page.getByText('Donation receipt #1')).toBeVisible();
  await expect(page.getByText(/\d+(?:,\d{3})*(?:\.\d+)? XLM/).first()).toBeVisible();

  const campaignLink = page.locator('a[href^="/campaigns/"]').first();
  await expect(campaignLink).toBeVisible();
  await expect(campaignLink).toHaveAttribute('href', /^\/campaigns\/\d+$/);
});
