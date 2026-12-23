import { expect, test } from '@playwright/test';

const DOIS = [
  '10.1002/j.1538-7305.1949.tb00928.x',
  '10.1080/0161-118691861001',
  '10.1080/01611194.2011.583711',
  '10.1145/1180405.1180435',
  '10.48550/arXiv.1912.04519',
  '10.1080/01611190600803819',
  '10.6028/NIST.FIPS.197-upd1',
  '10.6028/NIST.SP.800-38D',
];

test('Further reading is initially visible outside main with pinned DOI text and order', async ({ page }) => {
  await page.goto('.');
  const section = page.locator('#further-reading');
  await expect(section).toBeVisible();
  await expect(section.locator('h2')).toHaveText('Further reading');
  expect(await section.evaluate((node) => node.closest('main'))).toBeNull();
  const links = section.locator('a[href^="https://doi.org/"]');
  await expect(links).toHaveCount(DOIS.length);
  expect(await links.evaluateAll((nodes) => nodes.map((node) => ({
    text: node.textContent,
    href: (node as HTMLAnchorElement).href,
  })))).toEqual(DOIS.map((doi) => ({
    text: `doi:${doi}`,
    href: `https://doi.org/${doi}`,
  })));
});

test('Further reading remains visible from Full Arc and Challenge tabs', async ({ page }) => {
  await page.goto('.');
  for (const id of ['full-arc', 'challenge']) {
    await page.locator(`#tab-${id}`).click();
    await expect(page.locator(`#panel-${id}`)).toBeVisible();
    await expect(page.locator('#further-reading')).toBeVisible();
  }
});
