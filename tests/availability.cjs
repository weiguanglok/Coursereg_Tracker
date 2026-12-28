// Run with Node and Playwright. Set BROWSER_CHANNEL=msedge to use installed Edge.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const db = require('../data/coursereg_data.json');
const periods = require('../data/metadata.json').periods;

async function check(browser, width) {
  const page = await browser.newPage({
    viewport: { width, height: width < 400 ? 650 : 950 },
    reducedMotion: 'reduce',
  });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  if (!process.env.SITE_URL) {
    await page.route('http://localhost/**', route => {
      const file = new URL(route.request().url()).pathname.slice(1) || 'index.html';
      const local = path.resolve(__dirname, '..', file);
      return fs.existsSync(local) ? route.fulfill({ path: local }) : route.fulfill({ status: 404 });
    });
  }
  await page.goto(process.env.SITE_URL || 'http://localhost/');
  const click = selector => page.locator(selector).click();
  const search = code => page.fill('#search-input', code);
  const status = code => page.innerText('[data-code="' + code + '"] .offering');
  const fit = async () => assert(await page.evaluate(() =>
    [document.documentElement, ...document.querySelectorAll('dialog[open], dialog[open] .body')]
      .every(el => el.scrollWidth <= el.clientWidth + 1)), 'overflow at ' + width);
  const filters = () => click('[data-open="filters"]');
  const apply = () => click('#filters .primary');
  await page.waitForSelector('.identity');
  const toggle = page.locator('#oversubscribed-toggle');
  const checkOversubscribed = async key => {
    const expected = Object.values(db).filter(c => {
      const record = c.history[key];
      return record && record.demand > record.vacancy;
    }).map(c => c.code).sort();
    const actual = await page.evaluate(() => matched.map(row => row.c.code).sort());
    assert.equal(actual.length, expected.length, key);
    assert.deepEqual(actual, expected);
    return expected;
  };
  await toggle.check();
  for (const { key } of periods) {
    await page.selectOption('#period-select', key);
    await checkOversubscribed(key);
  }
  await page.selectOption('#period-select', '2026/2027_S1_R3');
  const round = '2026/2027_S1_R3';
  const codes = await checkOversubscribed(round);
  if (width === 1440) {
    const download = page.waitForEvent('download');
    await click('#export');
    const csv = fs.readFileSync(await (await download).path(), 'utf8');
    assert.deepEqual(csv.split('\r\n').slice(1).map(line => line.split('"')[1]).sort(), codes);
  }
  await search('AR2328');
  assert.equal(await page.locator('[data-code="AR2328"]').count(), 0);
  await search('');
  await toggle.uncheck();
  assert.equal(await page.evaluate(() => matched.length), Object.values(db).filter(c => c.history[round]).length);
  await fit();
  for (const [code, label] of [
    ['AR1101A', 'Offered'], ['AR5423', 'Outside round'], ['ACC3714', 'Unconfirmed'],
    ['MNO4861C', 'Unconfirmed'], ['AR2328', 'Not offered'],
  ]) {
    await search(code);
    assert((await status(code)).startsWith(label), code);
    await fit();
  }
  await click('[data-code="AR2328"]');
  await fit();
  assert.match(await page.innerText('#details'), /Not offered/);
  assert.match(await page.innerText('#details'), /AY24\/25/);
  await click('#course-modal [data-close]');
  await click('#results [data-pick="AR2328"]');
  await click('#tray [data-open="compare"]');
  assert.match(await page.innerText('#comparison'), /Not offered/);
  await fit();
  await click('#compare [data-close]');
  await click('#discard');
  await filters();
  await fit();
  await page.check('[name=hideUnavailable]');
  await apply();
  assert.equal(await page.locator('[data-code="AR2328"]').count(), 0);
  assert.match(await status('AR2328A'), /^(Offered|Outside round)/);
  await page.selectOption('#period-select', '2024/2025_S1_R3');
  assert.equal(await status('AR2328'), 'Offered · Sem 1');
  await page.selectOption('#period-select', '2026/2027_S1_R3');
  assert.equal(await page.locator('[data-code="AR2328"]').count(), 0);
  await search('ACC3714');
  assert.equal(await status('ACC3714'), 'Unconfirmed');
  await search('');
  await filters();
  assert(await page.isChecked('[name=hideUnavailable]'));
  await page.check('[name=archive]');
  await apply();
  await toggle.check();
  await checkOversubscribed(round);
  await toggle.uncheck();
  for (const { ay, key } of periods) {
    await page.selectOption('#period-select', key);
    const expected = Object.values(db).filter(c => c.offerings[ay]?.length !== 0);
    assert.deepEqual(await page.evaluate(() => matched.map(row => row.c.code).sort()),
      expected.map(c => c.code).sort());
  }
  await page.selectOption('#period-select', '2026/2027_S1_R3');
  if (width === 1440) {
    const download = page.waitForEvent('download');
    await click('#export');
    const csv = fs.readFileSync(await (await download).path(), 'utf8');
    assert(csv.includes('NUSMods availability') && !csv.includes('Not offered') && csv.includes('Unconfirmed'));
  }
  for (const key of ['1', '2', 'sem1', 'sem2', 'both', '3', '4']) {
    await filters();
    await page.selectOption('#sem-filter-select', key);
    await apply();
    assert(await page.evaluate(k => matched.length > 0 && matched.every(({ c }) => {
      const terms = c.offerings[current.ay];
      if (k === 'both') return terms.includes(1) && terms.includes(2);
      if (k.startsWith('sem')) return terms.join() === k.slice(-1);
      return terms.includes(+k);
    }), key), 'semester ' + key);
  }
  await filters();
  await click('#filters [type=reset]');
  await apply();
  await search('AR2328');
  assert.equal(await status('AR2328'), 'Not offered');
  await fit();
  assert.deepEqual(errors, []);
  console.log(width, 'passed');
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL });
  try {
    await Promise.all([320, 390, 768, 1440].map(width => check(browser, width)));
  } finally {
    await browser.close();
  }
})();
