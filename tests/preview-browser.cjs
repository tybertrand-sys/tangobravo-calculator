// Real-browser checks for the preview. No production URL is used.
const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { chromium } = require('playwright');

const assets = new Map([
  ['', ['index.html', 'text/html']],
  ['index.html', ['index.html', 'text/html']],
  ['manifest.json', ['manifest.json', 'application/manifest+json']],
  ['crowned-lion.png', ['crowned-lion.png', 'image/png']],
  ['tangobravo-wordmark.webp', ['tangobravo-wordmark.webp', 'image/webp']],
  ['entry-cue.js', ['entry-cue.js', 'text/javascript']],
  ['sw.js', ['sw.js', 'text/javascript']],
]);
const root = resolve(__dirname, '..');
const server = createServer((req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  const asset = path.startsWith('/preview/') && assets.get(path.slice(9));
  if (!asset) {
    res.writeHead(404);
    return res.end('Not found');
  }
  res.writeHead(200, { 'Content-Type': asset[1] });
  res.end(readFileSync(resolve(root, asset[0])));
});

async function main() {
  await new Promise((ok, fail) => server.listen(0, '127.0.0.1', ok).once('error', fail));
  const url = 'http://127.0.0.1:' + server.address().port + '/preview/';
  let browser;
  try {
    browser = await chromium.launch();
    for (const width of [320, 412, 1280]) {
      const small = width < 500;
      const context = await browser.newContext({
        viewport: { width, height: 850 }, isMobile: small, hasTouch: small,
        reducedMotion: 'reduce',
      });
      try {
        const page = await context.newPage();
        page.setDefaultTimeout(10000);
        const crashes = [];
        page.on('pageerror', error => crashes.push(error.message));
        const el = id => page.locator('#' + id);
        await page.goto(url);
        const crest = page.getByAltText('TangoBravo', {exact:true});
        await crest.evaluate(img => img.decode());
        assert.equal(await crest.isVisible(), true);
        assert.deepEqual(await crest.evaluate(img => [img.naturalWidth, img.naturalHeight, getComputedStyle(img).filter]), [840, 280, 'none']);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
        assert.equal(await crest.evaluate(img => Math.abs(img.clientWidth / img.clientHeight - 3) < 0.02), true);
        const affiliate = page.getByRole('link', {name:/Visit LMRX Labs.*TANGOBRAVO/});
        assert.equal(await affiliate.getAttribute('href'), 'https://lmrxlabs.com/?coupon=TANGOBRAVO');
        assert.equal(await affiliate.getAttribute('rel'), 'sponsored');
        assert.equal(await affiliate.getAttribute('aria-describedby'), 'affiliate-disclosure');
        assert.match(await page.locator('#affiliate-disclosure').textContent(), /may earn a commission/);
        assert.equal(await affiliate.isVisible(), true);
        assert.equal(await affiliate.evaluate(link => getComputedStyle(link).borderTopColor), 'rgb(118, 173, 255)');
        assert.notEqual(await affiliate.evaluate(link => getComputedStyle(link).backgroundColor), await el('calculate').evaluate(button => getComputedStyle(button).backgroundColor));
        assert.equal(await affiliate.evaluate(link => link.getBoundingClientRect().height >= 54), true);
        const sizes = await page.evaluate(() => Object.fromEntries(
          ['label[for=singleName]', '#singleMg', '#calculate', '.title', '#results .caption', '#affiliate-disclosure']
            .map(selector => [selector, parseFloat(getComputedStyle(document.querySelector(selector)).fontSize)])
        ));
        for (const [selector, min] of Object.entries({
          'label[for=singleName]':16, '#singleMg':18, '#calculate':19, '.title':16,
          '#results .caption':15, '#affiliate-disclosure':14
        })) assert.ok(sizes[selector] >= min, selector + ' text size');
        assert.ok(await el('calculate').evaluate(button => button.getBoundingClientRect().height >= 54));
        const badges = await page.locator('.step').evaluateAll(steps => steps.map(step => [step.textContent.trim(),getComputedStyle(step).clipPath]));
        assert.deepEqual(badges, [['1','none'],['2','none'],['3','none'],['4','none']]);
        await page.keyboard.press('Tab');
        assert.equal(await page.evaluate(() => document.activeElement.id), 'singleBtn');
        await el('calculate').click();
        assert.equal(await page.getByRole('alert').isVisible(), true);
        assert.equal(await el('results').isVisible(), false);
        const entered=id=>el(id).evaluate(field=>field.classList.contains('is-entered'));
        assert.equal(await entered('singleMg'), false);
        await el('singleMg').fill('0');
        assert.equal(await entered('singleMg'), false);
        await el('singleMg').fill('10');
        assert.equal(await entered('singleMg'), true);
        assert.equal(await el('singleMg').evaluate(field=>getComputedStyle(field).color), 'rgb(148, 197, 255)');
        await el('singleMg').fill('');
        assert.equal(await entered('singleMg'), false);
        await page.locator('[data-water="2"]').click();
        assert.equal(await entered('waterMl'), true);
        await el('syringe').selectOption('50');
        assert.equal(await entered('syringe'), true);
        await el('reset').click();
        assert.equal(await entered('waterMl'), false);
        assert.equal(await entered('syringe'), false);
        await el('blendBtn').click();
        assert.equal(await el('blendBtn').getAttribute('aria-pressed'), 'true');
        assert.equal(await page.locator('[data-remove="0"]').isDisabled(), true);
        await el('addCompound').click();
        await el('compound-name-2').fill('Sample C');
        assert.equal(await entered('compound-name-2'), true);
        await el('doseBasis').selectOption('c2');
        await page.locator('[data-remove="0"]').click();
        assert.equal(await el('doseBasis').inputValue(), 'c1');
        assert.equal(await page.locator('#doseBasis option:checked').textContent(), 'Sample C');
        await el('addCompound').click();
        await page.locator('[data-remove="1"]').click();
        assert.equal(await el('doseBasis').inputValue(), '');
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
        await el('reset').click();
        assert.equal(await el('singleBtn').getAttribute('aria-pressed'), 'true');
        await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, {timeout: 15000});
        await context.setOffline(true);
        await page.reload();
        await crest.evaluate(img => img.decode());
        assert.equal(await page.title(), 'TangoBravo Calculator');
        await el('blendBtn').click();
        assert.equal(await el('blendFields').isVisible(), true);
        assert.deepEqual(crashes, []);
        if (width === 412) {
          await el('reset').click();
          await el('singleName').fill('Sample');
          await el('singleMg').fill('10');
          await el('singleMg').blur();
          await page.evaluate(() => window.scrollTo(0, 0));
          await page.screenshot({ path: 'tangobravo-phone-preview.png', fullPage: true });
        }
        console.log(width + 'px: layout, keyboard, blend behavior and offline reload passed');
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser?.close();
    server.close();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
