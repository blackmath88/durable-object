import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import '../sync-story.mjs'

const browser = await chromium.launch()
try {
  for (const width of [360, 1280]) {
    const page = await browser.newPage({
      viewport: {width, height: 800},
      reducedMotion: width === 360 ? 'reduce' : 'no-preference'
    })
    const errors = []
    page.on('pageerror', error => errors.push(String(error)))
    page.setDefaultTimeout(5000)
    await page.goto(pathToFileURL(resolve('story.html')).href + '#mission')
    const click = name => page.getByRole('button', {name, exact:true}).click()
    const status = async text => assert.match(await page.locator('#say').innerText(), text)
    assert.equal(await page.locator('#hd').innerText(), 'Did the job start?')
    await click('Start & lose reply')
    await status(/reply lost/)
    await click('Retry the same ID')
    await status(/no second start/)
    await click('Move to linuc')
    await click('Return bruh’s result')
    await status(/refused/)
    await click('Finish on linuc')
    await status(/2 starts/)
    await page.locator('#act summary').click()
    assert.match(await page.locator('#act details').innerText(), /reject completion/)
    await click('Restart')
    await click('Start & lose reply')
    await click('Retry the same ID')
    await click('Finish on bruh')
    await status(/1 start$/)
    await page.keyboard.press('ArrowRight')
    assert.equal(await page.locator('#hd').innerText(), 'What deserves a name?')
    await page.keyboard.press('ArrowLeft')
    await status(/Ready to send/)
    assert.deepEqual(errors, [])
    await page.close()
  }
} finally {
  await browser.close()
}
