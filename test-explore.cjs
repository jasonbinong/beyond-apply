/* Run with Playwright and Chromium installed. Pass a local preview URL to test before deployment. */
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const url = process.argv[2] || 'https://jasonbinong.github.io/beyond-apply/'

async function run() {
  const browser = await chromium.launch({channel: process.env.BROWSER_CHANNEL || undefined})
  try {
    for (const width of [375, 1440]) {
      const page = await browser.newPage({viewport: {width, height: 850}})
      const errors = []
      page.on('pageerror', error => errors.push(error.message))
      await page.goto(url, {waitUntil: 'domcontentloaded'})
      await page.getByText('Explore', {exact: true}).first().click()
      for (const query of ['', 'Remote AI internships', 'Python jobs in MD']) {
        if (query.startsWith('Python')) await page.locator('#resetJobs').click()
        if (query) await page.getByText(query, {exact: true}).first().click()
        await page.waitForFunction(() => /matching role/.test(document.querySelector('#feedNotice').innerText))
        const result = await page.locator('#feedNotice').innerText()
        console.log(width, query || 'All jobs', result)
        assert.deepEqual(errors, [])
        assert.match(result, /^[1-9]/)
        assert.ok(await page.locator('#feed').innerText())
      }
      await page.click('#resetJobs')
      await page.waitForSelector('[data-do="versus"]')
      await page.click('[data-do="versus"]')
      await page.locator('.jobPick').nth(1).click()
      await page.click('[data-do="versus"]')
      assert.equal(await page.locator('#baCompare article').count(),2)
      await page.goto(url+'?capture=1&view=applications')
      assert.equal(await page.locator('.lanes article').count(),0)
      assert.equal(await page.getByText(/Try a demo|Open demo/i).count(),0)
      assert.deepEqual(errors,[])
      await page.close()
    }
  } finally {
    await browser.close()
  }
}
run().catch(error => {console.error(error); process.exitCode = 1})
