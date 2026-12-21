const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const signInOwner = require('./owner_login.cjs');
const base = process.env.TVC15_TEST_BASE || 'http://localhost:8790';

(async () => {
  const browser = await chromium.launch();
  try {
    async function page() {
      const context = await browser.newContext({viewport: {width: 390, height: 844}, serviceWorkers: 'block'});
      await context.route(/image\.tmdb\.org|fonts\.g/, route => route.fulfill({status: 200, body: ''}));
      return context.newPage();
    }
    const contributor = await page(), owner = await page(), visitor = await page();
    await contributor.goto(base);
    await contributor.click('[data-amode="up"]');
    await contributor.fill('input[name=u]', 'curator');
    await contributor.fill('input[name=n]', 'Private display name');
    await contributor.fill('input[name=p]', 'pass for curator');
    await contributor.click('form[data-auth] button[type=submit]');
    await contributor.check('[data-kok]');
    await contributor.click('[data-knext]');
    await contributor.click('[data-ostart="list"]');
    await contributor.waitForSelector('.fx-tabbar');

    await contributor.goto(base + '/editorial?type=guest-picks');
    await contributor.getByRole('link', {name: 'Curate your Guest Picks'}).click();
    await contributor.getByRole('link', {name: 'New selection'}).click();
    await contributor.getByLabel('Title', {exact: true}).fill('Ten nights at the cinema');
    await contributor.getByLabel('Approved public attribution').fill('Cinema Guest');
    await contributor.getByRole('button', {name: 'Save draft'}).click();
    await contributor.waitForURL(/\/guest-picks\/\d+$/);
    await contributor.getByText('0 of 10 films selected.').waitFor();

    const addFilm = async title => {
      await contributor.getByLabel('Search the film catalogue').fill(title);
      await contributor.locator('#ed-results button').first().click();
    };
    for (const title of ['Stalker', 'Solaris', 'Close-Up', 'Persona', 'Mirror', 'Breathless', 'Taste of Cherry', 'The Conversation', 'Heat', 'Paris Texas']) {
      await addFilm(title);
    }
    assert.equal(await contributor.locator('.ed-edit-films li').count(), 10);
    assert.ok(await contributor.getByRole('button', {name: 'Submit for review', exact: true}).isDisabled());
    await contributor.getByRole('button', {name: 'Preview'}).click();
    assert.equal(await contributor.locator('.ed-films li').count(), 10);
    await contributor.getByRole('button', {name: 'Back to editing'}).click();
    await contributor.getByRole('button', {name: 'Save draft'}).click();
    await contributor.getByRole('button', {name: 'Submit for review', exact: true}).click();
    assert.ok(await contributor.getByRole('button', {name: 'Confirm submit for review'}).isDisabled());
    await contributor.getByLabel('I consent to public publication').check();
    await contributor.getByRole('button', {name: 'Confirm submit for review'}).click();
    await contributor.locator('.ed-workflow').getByText('Submitted', {exact: true}).waitFor();

    await visitor.goto(base + '/editorial?type=guest-picks');
    await visitor.getByText('Nothing has been published here yet.').waitFor();
    await signInOwner(owner, base);
    await owner.goto(base + '/admin/editorial?status=submitted');
    await owner.getByRole('link', {name: 'Ten nights at the cinema'}).click();
    await owner.getByRole('button', {name: 'Publish', exact: true}).click();
    await owner.getByRole('button', {name: 'Confirm publish', exact: true}).click();
    await owner.getByRole('link', {name: 'Open published feature'}).waitFor();
    await visitor.reload();
    await visitor.getByRole('link', {name: /Ten nights at the cinema/}).click();
    await visitor.getByRole('heading', {name: 'Ten nights at the cinema'}).waitFor();
    assert.equal(await visitor.locator('.ed-films li a').count(), 10);
    assert.equal(await visitor.locator('.ed-article').getByText('Cinema Guest', {exact: true}).count(), 1);
    assert.equal(await visitor.getByText('Private display name', {exact: true}).count(), 0);
    assert.ok((await visitor.locator('link[rel=canonical]').getAttribute('href')).endsWith(new URL(visitor.url()).pathname));
    assert.ok(await visitor.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await contributor.reload();
    await contributor.locator('.ed-workflow').getByText('Published', {exact: true}).waitFor();
    assert.equal(await contributor.getByRole('button', {name: 'Save draft'}).count(), 0);
    console.log('ALL PASSED');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
