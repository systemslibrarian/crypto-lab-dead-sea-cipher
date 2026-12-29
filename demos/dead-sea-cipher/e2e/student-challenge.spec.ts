import { expect, test, type Page } from '@playwright/test';

import corpus from '../python/fixtures/affine-corpus.json' with { type: 'json' };
import { HINTS } from '../src/challenge-hints';

async function enter(page: Page): Promise<void> {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./#challenge');
  await expect(page.locator('#student-code')).toBeVisible({ timeout: 180_000 });
  await expect(page.locator('#tab-challenge')).toHaveAttribute('aria-selected', 'true');
}

async function loadWorked(page: Page): Promise<void> {
  const disclosure = page.locator('#student-worked');
  if ((await disclosure.getAttribute('open')) === null) await disclosure.locator('summary').click();
  await page.locator('#student-load-worked').click();
}

async function runBatch(page: Page, trials = 20): Promise<number> {
  await page.locator('#student-trials').fill(String(trials));
  await page.locator('#student-run').click();
  await expect(page.locator('#student-state')).toHaveAttribute('data-state', 'complete', { timeout: 180_000 });
  await expect(page.locator('#student-completed')).toHaveText(String(trials));
  return Number(await page.locator('#student-wins').textContent());
}

test.describe('Python Challenge', () => {
  test.setTimeout(300_000);

  test('standard identity, final-tab placement, lazy runtime and legacy links remain exact', async ({ page }) => {
    const pythonRequests: string[] = [];
    page.on('request', (request) => { if (request.url().includes('/pyodide/')) pythonRequests.push(request.url()); });
    await page.goto('.');
    await expect(page.locator('html')).toHaveAttribute('data-app-ready', 'true');
    await expect(page.locator('.cl-hero + .challenge-callout a')).toHaveText('🎯 Challenge — write your own attack in Python and measure it →');
    await expect(page.locator('#tab-challenge')).toHaveText('Challenge');
    await expect(page.locator('.timeline-nav [role="tab"]').last()).toHaveText(/Challenge/);
    await expect(page.locator('.era-panel').last()).toHaveId('panel-challenge');
    expect(pythonRequests).toEqual([]);
    for (const anchor of ['student-adversary', 'attack-challenge', 'challenge']) {
      await page.goto(`./#${anchor}`);
      await expect(page).toHaveURL(/#challenge$/);
      await expect(page.locator('#student-code')).toBeVisible({ timeout: 180_000 });
      await expect(page.locator('#tab-challenge')).toHaveAttribute('aria-selected', 'true');
    }
    await expect(page.locator('#challenge h2')).toHaveText('Challenge');
    await expect(page.locator('.challenge-kind')).toHaveText('Recover');
    await expect(page.locator('.challenge-level')).toHaveText('Beginner');
    await expect(page.locator('#challenge')).toHaveAttribute('data-language', 'python');
    await expect(page.locator('input[name="student-language"]')).toHaveCount(0);
    await expect(page.locator('#student-code')).toHaveValue(/^def recover\(oracle\) -> bytes:/);
    expect(await page.locator('[data-challenge-part]').evaluateAll((nodes) => nodes.map((node) => (node as HTMLElement).dataset.challengePart))).toEqual([
      'title', 'goal', 'intro', 'reference', 'editor', 'execution', 'results', 'solution', 'share', 'kit',
    ]);
    await expect(page.locator('#student-python-kit a')).toHaveAttribute('href', 'dead-sea-cipher-python-kit.zip');
    expect(pythonRequests).toEqual([]);
  });

  test('worked chi-square recovery wins while the fixed starter stays near its one-in-312 baseline', async ({ page }) => {
    await enter(page);
    expect(await runBatch(page)).toBeLessThan(20);
    await loadWorked(page);
    expect(await runBatch(page, 20)).toBe(20);
    await expect(page.locator('#student-trial')).toContainText(/exact affine key recovered/i);
    await expect(page.locator('#student-stat-explanation')).toContainText('new random key and a new random text of at least 300 letters');
  });

  test('the public paragraphs do not give the key away: the page never encrypts a whole paragraph', async ({ page }) => {
    await enter(page);
    // A program that knows the ten paragraphs looks for one whose first letters fit the ciphertext under some key.
    const paragraphs = JSON.stringify(corpus.map((text) => text.replace(/[^A-Z]/g, '').slice(0, 24)));
    const source = [
      `PREFIXES = ${paragraphs}`,
      'def recover(oracle) -> bytes:',
      '    letters = "".join(ch for ch in oracle.challenge(None) if ch.isalpha())[:24]',
      '    for p in PREFIXES:',
      '        for a in (1, 3, 5, 7, 9, 11, 15, 17, 19, 21, 23, 25):',
      '            for b in range(26):',
      '                if "".join(chr(65 + (a * (ord(c) - 65) + b) % 26) for c in p) == letters:',
      '                    return bytes([a, b])',
      "    raise ValueError('no paragraph fits')",
      '',
    ].join('\n');
    await page.locator('#student-code').fill(source);
    await page.locator('#student-run').click();
    await expect(page.locator('#student-state')).toHaveAttribute('data-state', 'error', { timeout: 180_000 });
    await expect(page.locator('#student-state')).toContainText('no paragraph fits');
    await expect(page.locator('#student-wins')).toHaveText('0');
  });

  test('a second call, a wrong argument and a wrong number of bytes end the run with the words the student sees', async ({ page }) => {
    test.setTimeout(600_000);
    await enter(page);
    for (const [source, message] of [
      ['def recover(oracle) -> bytes:\n    oracle.challenge(None)\n    try:\n        oracle.challenge(None)\n    except Exception:\n        pass\n    return bytes([7, 3])\n',
        'Over budget: this game allows 1 oracle call, and your program made call number 2 (oracle.challenge).'],
      ['def recover(oracle) -> bytes:\n    oracle.challenge()\n    return bytes([7, 3])\n', 'Call challenge(None).'],
      ['def recover(oracle) -> bytes:\n    oracle.challenge(None)\n    return bytes([7, 3, 0])\n', 'recover(oracle) must return exactly two bytes [a, b]; received 3.'],
      ['def recover(oracle) -> bytes:\n    oracle.challenge(None)\n    return bytes([7, 26])\n', 'The second byte b must be an integer from 0 through 25.'],
    ] as const) {
      await page.locator('#student-code').fill(source);
      await page.locator('#student-run').click();
      await expect(page.locator('#student-state')).toHaveAttribute('data-state', 'error', { timeout: 180_000 });
      await expect(page.locator('#student-state')).toContainText(message);
      await expect(page.locator('#student-wins')).toHaveText('0');
    }
  });

  test('keyboard and callout open the Challenge, and other tabs take #challenge out of the address', async ({ page }) => {
    await page.goto('.');
    await expect(page.locator('html')).toHaveAttribute('data-app-ready', 'true');
    await page.locator('#tab-atbash').focus();
    await page.keyboard.press('End');
    await expect(page.locator('#tab-challenge')).toBeFocused();
    await expect(page.locator('#student-code')).toBeVisible({ timeout: 180_000 });
    await expect(page).toHaveURL(/#challenge$/);
    await page.locator('#tab-caesar').click();
    await expect(page.locator('#panel-caesar')).toBeVisible();
    expect(new URL(page.url()).hash).toBe('');
    await page.locator('.challenge-callout a').click();
    await expect(page.locator('#tab-challenge')).toHaveAttribute('aria-selected', 'true');
    await expect(page).toHaveURL(/#challenge$/);
    // The address already ends in #challenge: the callout must still open the tab.
    await page.locator('#tab-caesar').focus();
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('#panel-atbash')).toBeVisible();
    await page.evaluate(() => history.replaceState(null, '', '#challenge'));
    await page.locator('.challenge-callout a').click();
    await expect(page.locator('#tab-challenge')).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#panel-challenge')).toBeVisible();
    await expect(page.locator('#student-code')).toBeVisible();
    // The program in the editor survives a change of tab.
    await page.locator('#student-code').fill('def recover(oracle) -> bytes:\n    return bytes([7, 3])\n');
    await page.locator('#tab-otp').click();
    await page.locator('#tab-challenge').click();
    await expect(page.locator('#student-code')).toHaveValue('def recover(oracle) -> bytes:\n    return bytes([7, 3])\n');
  });

  test('edits retire results, no-op events preserve them, reruns are fresh, and duplicate submissions are ignored', async ({ page }) => {
    await enter(page);
    await page.locator('#student-trials').fill('10');
    await page.locator('#student-run').click();
    await page.locator('#student-run').dispatchEvent('click');
    await expect(page.locator('#student-state')).toHaveAttribute('data-state', 'complete', { timeout: 180_000 });
    const first = await page.locator('#student-state').getAttribute('data-run-id');
    await expect(page.locator('#student-batches-attempted')).toHaveText('1');
    await page.locator('#student-code').dispatchEvent('input');
    await page.locator('#student-trials').dispatchEvent('input');
    await expect(page.locator('#student-state')).toHaveAttribute('data-state', 'complete');
    await expect(page.locator('#student-state')).toHaveAttribute('data-run-id', first!);
    await page.locator('#student-run').click();
    await expect(page.locator('#student-state')).toHaveAttribute('data-state', 'complete', { timeout: 180_000 });
    expect(await page.locator('#student-state').getAttribute('data-run-id')).not.toBe(first);
    await expect(page.locator('#student-batches-attempted')).toHaveText('2');
    await page.locator('#student-code').fill('def recover(oracle) -> bytes:\n    return bytes([7, 3])\n');
    await expect(page.locator('#student-state')).toHaveAttribute('data-state', 'retired');
    await expect(page.locator('#student-state')).toContainText('Run again');
  });

  test('fail-closed errors identify wrong types, exceptions, timeout and oversized sharing', async ({ page }) => {
    await enter(page);
    for (const [source, message] of [
      ['def recover(oracle) -> bytes:\n    return [7, 3]\n', 'must return bytes'],
      ["def recover(oracle) -> bytes:\n    raise ValueError('student boom')\n", 'student boom'],
    ] as const) {
      await page.locator('#student-code').fill(source);
      await page.locator('#student-run').click();
      await expect(page.locator('#student-state')).toHaveAttribute('data-state', 'error', { timeout: 180_000 });
      await expect(page.locator('#student-state')).toContainText(message);
      await expect(page.locator('#student-completed')).toHaveText('0');
    }
    await page.locator('#student-code').fill('def recover(oracle) -> bytes:\n    while True:\n        pass\n');
    await page.locator('#student-run').click();
    await expect(page.locator('#student-state')).toHaveAttribute('data-state', 'error', { timeout: 180_000 });
    await expect(page.locator('#student-state')).toContainText('time limit');
    await page.locator('#student-code').fill('def recover(oracle) -> bytes:\n    return bytes([1, 0])\n');
    await runBatch(page, 10);
    await page.locator('#student-code').fill(`# ${'x'.repeat(9000)}\ndef recover(oracle) -> bytes:\n    return bytes([1, 0])\n`);
    await page.locator('#student-share').click();
    await expect(page.locator('#student-share-status')).toContainText('too long to share as a link');
  });

  test('runtime-load failure names the cause, links the kit, and recovers', async ({ page }) => {
    await page.route('**/pyodide/**', (route) => route.fulfill({ status: 404, body: 'gone' }));
    await enter(page);
    await page.locator('#student-run').click();
    await expect(page.locator('#student-state')).toHaveAttribute('data-state', 'error', { timeout: 60_000 });
    await expect(page.locator('#student-state')).toContainText('Python could not be loaded');
    await expect(page.locator('#student-python-fallback a')).toHaveAttribute('href', 'dead-sea-cipher-python-kit.zip');
    await page.unroute('**/pyodide/**');
    await loadWorked(page);
    expect(await runBatch(page, 10)).toBe(10);
  });

  test('Share my solution stores code only in the fragment and never auto-runs it', async ({ page, context }) => {
    await enter(page);
    const source = 'def recover(oracle) -> bytes:\n    return bytes([7, 3])\n';
    await page.locator('#student-code').fill(source);
    await page.locator('#student-share').click();
    const link = await page.locator('#student-share-link').inputValue();
    const url = new URL(link);
    expect(url.search).toBe('');
    expect(url.hash.startsWith('#share=')).toBe(true);
    const second = await context.newPage();
    const requests: string[] = [];
    second.on('request', (request) => requests.push(request.url()));
    await second.goto(link);
    await expect(second.locator('#student-code')).toHaveValue(source);
    await expect(second.locator('#student-share-status')).toContainText('It has not been run');
    await expect(second.locator('#student-attempted')).toHaveText('0');
    await expect(second.locator('#tab-challenge')).toHaveAttribute('aria-selected', 'true');
    expect(requests.some((request) => request.includes('share='))).toBe(false);
    expect(requests.some((request) => request.includes('/pyodide/'))).toBe(false);
  });
});

test('every exercise has its own three hints, opened one at a time above the solution', async ({ page }) => {
  await page.goto('./#challenge');
  const exercise = page.locator('#student-exercise');
  await expect(exercise).toBeVisible();
  const items = page.locator('#student-hint-list > li');
  const next = page.locator('#student-hint-next');
  const ids = await exercise.locator('option').evaluateAll((all) => all.map((option) => (option as HTMLOptionElement).value));
  expect([...ids].sort()).toEqual(Object.keys(HINTS).sort());
  for (const [id, hints] of Object.entries(HINTS)) {
    await exercise.selectOption(id);
    await expect(items).toHaveCount(0);
    for (const [index, text] of [hints.look, hints.idea, hints.outline].entries()) {
      await next.click();
      await expect(items).toHaveCount(index + 1);
      await expect(items.last().locator('p')).toHaveText(text);
    }
    await expect(next).toBeHidden();
  }
  expect(await page.locator('#student-hints').evaluate((hints) => hints.nextElementSibling?.id)).toBe('student-worked');
});
