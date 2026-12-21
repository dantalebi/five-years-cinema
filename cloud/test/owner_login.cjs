module.exports = async function signInOwner(page, base) {
  await page.goto(base);
  await page.waitForSelector('form[data-auth]');
  await page.fill('input[name=u]', 'boss');
  await page.fill('input[name=p]', 'pass for boss');
  await page.click('form[data-auth] button[type=submit]');
  const initialView = await page.waitForSelector('.fx-tabbar, [data-ostart="list"]', {timeout: 15000});
  if (await initialView.getAttribute('data-ostart')) await initialView.click();
  await page.waitForSelector('.fx-tabbar');
};
