import { expect, test } from '@playwright/test';

test.describe('BriefReady Static Browser-Only E2E', () => {
  test('full workflow runs in browser with zero network requests containing request text', async ({
    page,
  }) => {
    const outboundRequests: string[] = [];
    page.on('request', (req) => {
      const url = req.url();
      const postData = req.postData() ?? '';
      if (!url.startsWith('http://127.0.0.1:4173/')) {
        outboundRequests.push(`${req.method()} ${url} ${postData}`);
      }
      if (url.includes('/api/')) {
        outboundRequests.push(`API_CALL:${url}`);
      }
      if (postData.includes('SECRET_CLIENT_PHRASE')) {
        outboundRequests.push(`LEAKED_TEXT:${postData}`);
      }
    });

    await page.goto('/');

    // Static build must NOT show SQLite save/history controls
    await expect(page.getByText(/Save to Database/i)).toHaveCount(0);

    // Clear to start screen, paste request, and analyse
    await page.getByRole('button', { name: 'Clear', exact: true }).click();
    const textarea = page.getByLabel('Client project request input');
    await textarea.fill(
      'SECRET_CLIENT_PHRASE We need a simple site for our bakery with a menu page and contact form. Launch before 10 March.'
    );
    await page.getByRole('button', { name: 'Analyse request' }).click();

    await expect(page.getByRole('heading', { name: 'Menu page' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Contact form', exact: true })).toBeVisible();

    // Click-to-source tracing highlights exact phrase
    await page.getByRole('button', { name: /Client request:/i }).first().click();
    await expect(page.getByTestId('source-highlight')).toBeVisible();

    // Switch to Questions tab and record client reply
    await page.getByRole('tab', { name: /Questions/i }).click();
    const answerInput = page.getByLabel('Client answer for question 1');
    await answerInput.fill('Send form messages to hello@bakery.example');
    await page.getByRole('button', { name: /Apply reply/i }).first().click();
    await expect(page.getByText(/Recorded client reply:/i)).toBeVisible();

    expect(outboundRequests).toEqual([]);
  });

  test('renders cleanly on a 360px wide phone without horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/');

    await expect(page.getByRole('heading', { name: 'BriefReady' })).toBeVisible();
    const hasOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > document.documentElement.clientWidth;
    });
    expect(hasOverflow).toBe(false);
  });
});
