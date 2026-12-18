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

test('unknown campaign shows not-found page', async ({ page }) => {
  const response = await page.goto('/campaigns/0');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('link', { name: 'Back to campaigns' })).toBeVisible();
});

test('unknown campaign with text id shows not-found page', async ({ page }) => {
  const response = await page.goto('/campaigns/abc');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('link', { name: 'Back to campaigns' })).toBeVisible();
});

test('unknown receipt shows not-found page', async ({ page }) => {
  const response = await page.goto('/receipts/0');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('link', { name: 'Back to campaigns' })).toBeVisible();
});

test('home page has no accessibility violations', async ({ page }) => {
  await page.goto('/');
  await injectAxe(page);
  await checkA11y(page, null, {
    detailedReport: true,
    detailedReportOptions: { html: true },
  });
});

test('campaign page has no accessibility violations', async ({ page }) => {
  await page.goto('/');
  const campaignLink = page.getByRole('link').filter({ has: page.locator('text=/\d+.*XLM/') }).first();
  await campaignLink.click();
  await injectAxe(page);
  await checkA11y(page, null, {
    detailedReport: true,
    detailedReportOptions: { html: true },
  });
});

test('receipt page has no accessibility violations', async ({ page }) => {
  await page.goto('/');
  const receiptLink = page.getByRole('link').filter({ hasText: /Receipt/ }).first();
  if (await receiptLink.isVisible()) {
    await receiptLink.click();
    await injectAxe(page);
    await checkA11y(page, null, {
      detailedReport: true,
      detailedReportOptions: { html: true },
    });
  }
});

test('home page does not overflow horizontally at 390px', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  const innerWidth = await page.evaluate(() => window.innerWidth);
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
});

test('campaign page does not overflow horizontally at 390px', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const campaignLink = page.getByRole('link').filter({ has: page.locator('text=/\d+.*XLM/') }).first();
  await campaignLink.click();
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  const innerWidth = await page.evaluate(() => window.innerWidth);
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
});

test('receipt page does not overflow horizontally at 390px', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const receiptLink = page.getByRole('link').filter({ hasText: /Receipt/ }).first();
  if (await receiptLink.isVisible()) {
    await receiptLink.click();
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    const innerWidth = await page.evaluate(() => window.innerWidth);
    expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
  }
});
