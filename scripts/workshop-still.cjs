// Makes assets/img/workshop.webp, the still picture of the landing page's 3D workshop. Run it after
// changing hero3d.js, with the site on http://127.0.0.1:8000 and Playwright installed:
//   node scripts/workshop-still.cjs [address]
const { chromium } = require('playwright');
const { writeFileSync } = require('fs');
const { join } = require('path');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ deviceScaleFactor: 2 });
  await page.goto(`${process.argv[2] || 'http://127.0.0.1:8000'}/mela.html`);
  const data = await page.evaluate(async () => {
    const { startWorkshop } = await import(new URL('assets/js/hero3d.js', location.href).href);
    const c = document.createElement('canvas'); c.style.cssText = 'width:540px;height:470px'; document.body.append(c);
    startWorkshop(c, { still: true }).step(0);
    return c.toDataURL('image/webp', .9);
  });
  writeFileSync(join(__dirname, '../assets/img/workshop.webp'), Buffer.from(data.split(',')[1], 'base64'));
  await browser.close();
})();
