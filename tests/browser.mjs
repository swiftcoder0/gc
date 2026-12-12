// A local static origin only. Every API response comes from this file.
import { chromium } from 'playwright-core'
import express from 'express'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'

const server = express().use(express.static('dist')).listen(0, '127.0.0.1')
let browser
try {
  browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--enable-unsafe-swiftshader'],
  })
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
  page.setDefaultTimeout(30000)
  const base = 'http://127.0.0.1:' + server.address().port + '/'
  const member = {
    id: 1,
    member_id: 'FIXTURE',
    full_name: 'Test Fixture',
    role_type: 'MEMBER',
    designation: 'UI/UX Designer',
    induction_message: 'Test welcome',
    has_acknowledged_welcome: false,
  }
  const announcements = ['GENERAL', 'PERSONAL'].map((target_type, id) => ({
    id: id + 1,
    title: 'Sample ' + target_type,
    target_type,
    target_member_id: id ? member.member_id : null,
    message: 'Sample message',
  }))
  const calls = [],
    errors = []
  let session = null
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text().slice(0, 100))
  })
  page.on('dialog', (d) => d.accept())
  await page.route('**/*', async (r) => {
    const req = r.request()
    if (!req.url().startsWith(base)) return r.fulfill({ status: 200, body: '', contentType: 'text/css' })
    const path = new URL(req.url()).pathname
    if (!path.startsWith('/api/')) return r.continue()
    const endpoint = path.slice(5)
    calls.push(req.method() + ' ' + endpoint)
    if (['auth/login', 'auth/admin-login'].includes(endpoint))
      session = { member, isAdmin: endpoint === 'auth/admin-login' }
    if (endpoint === 'auth/logout') session = null
    if (endpoint === 'auth/acknowledge-welcome') member.has_acknowledged_welcome = true
    return r.fulfill({
      json: { success: endpoint !== 'auth/me' || !!session, ...session, members: [member], announcements },
    })
  })
  const text = (s) => page.getByText(s, { exact: true })
  const click = (s) => text(s).click()
  const press = (key) => page.keyboard.press(key)
  const visit = (hash) => page.goto(base + '#' + hash, { waitUntil: 'domcontentloaded' })
  const scene = async (id, phase = 'still') => {
    await page.locator('.gc-tower[data-phase="' + phase + '"][data-scene="' + id + '"]').waitFor()
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
  }
  const snap = async (name) => {
    if (process.env.TOWER_SCREENSHOTS)
      await page.screenshot({ path: '.tower-review/' + name + '.jpg', quality: 90 })
  }
  const canvas = page.locator('canvas')
  const action = async (method, fn) => {
    const start = calls.length
    const response = page.waitForResponse(
      (res) => res.request().method() + ' ' + new URL(res.url()).pathname.slice(5) === method,
    )
    await fn()
    await response
    assert.ok(calls.slice(start).includes(method))
  }
  const submit = () => page.locator('form button[type=submit]').click()
  const fill = async (values) => {
    const inputs = page.locator('form input')
    for (const [i, value] of values.entries()) await inputs.nth(i).fill(value)
  }
  const login = async (admin) => {
    await click('Sign in')
    await click(admin ? 'Admin console' : 'Member portal')
    await snap(admin ? 'adminlogin' : 'memberlogin')
    await fill([member.member_id, randomUUID()])
    assert.equal(await canvas.count(), 0)
    await submit()
  }
  if (!process.env.ONLY_PRIVATE) {
    const listenerCounts = async () => {
      const client = await page.context().newCDPSession(page)
      const result = []
      for (const target of ['window', 'document', 'document.querySelector("canvas")']) {
        const {
          result: { objectId },
        } = await client.send('Runtime.evaluate', { expression: target })
        const { listeners } = await client.send('DOMDebugger.getEventListeners', { objectId })
        result.push(listeners.map((l) => l.type).sort())
      }
      await client.detach()
      return result
    }
    await page.goto(base, { waitUntil: 'domcontentloaded' })
    await scene(-1, 'intro')
    await page.waitForSelector('canvas[data-height]')
    await snap('flight')
    if (await text('Skip').isVisible()) await click('Skip')
    await scene(-1)
    await page.waitForTimeout(1600)
    await snap('entrance')
    await click('Sound off')
    await click('Enter the tower')
    await scene(0, 'enter')
    await scene(0)
    assert.equal(await canvas.count(), 1)
    await page.mouse.click(1145, 259)
    await scene(3, 'ride')
    await page.waitForSelector('canvas[data-level="2"]')
    await snap('travel')
    await scene(3)
    assert.equal(await canvas.getAttribute('data-height'), '48.00')
    await page.mouse.click(925, 415)
    await page.locator('.gc-replay[aria-disabled=true]').waitFor()
    await page.locator('.gc-replay[aria-disabled=false]').waitFor()
    await page.locator('.gc-replay').press('Enter')
    await page.locator('.gc-replay[aria-disabled=true]').waitFor()
    const fps = await page.evaluate(
      () =>
        new Promise((resolve) => {
          const start = performance.now()
          let n = 0
          function check() {
            n++
            const elapsed = performance.now() - start
            if (elapsed >= 3500) resolve(((n * 1000) / elapsed).toFixed(1))
            else requestAnimationFrame(check)
          }
          requestAnimationFrame(check)
        }),
    )
    console.log('Headless 1366x768 gallery, rAF/s', fps)
    await click('Back to lift')
    await scene(0)
    await press('ArrowDown')
    await press('ArrowUp')
    await press('Enter')
    await scene(4, 'ride')
    await click('Skip')
    await scene(4)
    assert.equal(
      await page.locator('.gc-instagram').getAttribute('href'),
      'https://www.instagram.com/gothamcollage/',
    )
    await press('Escape')
    await scene(0)
    assert.equal(await canvas.getAttribute('data-level'), '4')
    await press('1')
    await scene(1, 'ride')
    await page.waitForSelector('canvas[data-level="2"]')
    await scene(1)
    await press('ArrowRight')
    await page.locator('.gc-story p').waitFor()
    await press('2')
    await scene(2)
    await click('Build')
    await click('Launch')
    await text('Take a promising project toward launch.').waitFor()
    await page.goBack()
    await scene(1)
    await page.goForward()
    await scene(2)
    const before = await listenerCounts()
    for (let i = 0; i < 2; i++) {
      await visit('about')
      await scene(1)
      await click('Projects')
      await scene(3)
      assert.equal(await canvas.count(), 1)
    }
    assert.deepEqual(await listenerCounts(), before)
    await click('Sound on')
    await click('Studio')
    await press('Escape')
    assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Studio')
    await canvas.evaluate((el) => el.dispatchEvent(new Event('webglcontextlost')))
    await page.waitForSelector('.gc-lite')
    assert.equal(await canvas.count(), 0)
    assert.deepEqual(errors, [])
    console.log(
      'Passed approach, entry, panel, 00-03, bite, skip, 04-01, story, lab, history and context loss',
    )
  }
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await visit('signin')
  await page.waitForSelector('.gc-private form')
  await visit('projects')
  await scene(3)
  assert.equal(await canvas.count(), 0)
  await page.setViewportSize({ width: 360, height: 740 })
  await login(false)
  await text('Continue to Profile').waitFor()
  await snap('letter')
  const download = page.waitForEvent('download')
  await click('DOWNLOAD INDUCTION LETTER')
  const pdf = await readFile(await (await download).path())
  assert.equal(pdf.subarray(0, 4).toString(), '%PDF')
  assert.match(pdf.toString('latin1'), /MediaBox\s*\[0 0 595\.2\d* 841\.8/)
  await action('POST auth/acknowledge-welcome', () => click('Continue to Profile'))
  await text('Sample GENERAL').waitFor()
  await text('Sample PERSONAL').waitFor()
  await snap('profile')
  await click('Induction Letter')
  await click('Continue to Profile')
  await page.reload()
  await click('Sign Out')
  await scene(-1)
  console.log('Passed reduced motion, member session, A4 download, acknowledgment, messages and re-reading')
  await login(true)
  await page.getByRole('region', { name: 'Member registry' }).waitFor()
  await snap('registry')
  assert.ok(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    'Registry wider than viewport',
  )
  await click('Create Member')
  await fill(['SAMPLE', 'Sample Fixture', randomUUID()])
  await page.locator('form textarea').fill('Sample induction')
  await action('POST admin/members', submit)
  await page.getByTitle('Edit details and induction message').click()
  await page.locator('form textarea').fill('Edited welcome')
  await page.locator('form input[type=password]').fill(randomUUID())
  await action('PUT admin/members/FIXTURE', submit)
  await action('POST admin/members/reset-welcome', () => page.getByTitle('Reset first-login status').click())
  await action('DELETE admin/members/FIXTURE', () => page.getByTitle('Delete', { exact: true }).click())
  await click('Announcements (2)')
  for (const personal of [false, true]) {
    if (personal) {
      await page.getByText(/Personal \(Direct to Member\)/).click()
      await page.locator('form select').selectOption({ index: 1 })
    }
    await fill(['Fixture notice'])
    await page.locator('form textarea').fill('Local test')
    await action('POST admin/announcements', submit)
  }
  await action('DELETE admin/announcements/1', () => page.getByTitle('Delete announcement').first().click())
  await click('Change Credentials')
  const value = randomUUID()
  await fill([randomUUID(), 'SAMPLE', value, value])
  await action('PUT admin/change-credentials', submit)
  await click('Sign Out Admin')
  await scene(-1)
  assert.deepEqual(errors, [])
  console.log('Passed isolated admin member operations, messages, credentials and logout')
  if (!process.env.ONLY_PRIVATE) {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.route('**/ChattyBird.glb', async (r) => {
      await new Promise((resolve) => setTimeout(resolve, 1700))
      await r.fulfill({ status: 200, body: 'invalid glb fixture' })
    })
    await visit('member')
    await page.waitForSelector('.gc-private form')
    await visit('projects')
    await scene(3)
    await page.waitForSelector('.gc-lite')
    await page.getByLabel('Navigation', { exact: true }).click()
    await page.getByRole('link', { name: 'Story', exact: true }).click()
    await scene(1)
    await page.addInitScript(() =>
      Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }),
    )
    await page.reload()
    await page.waitForSelector('.gc-lite')
    assert.equal(await canvas.count(), 0)
    assert.deepEqual(errors, [])
    console.log('Passed delayed invalid asset and unavailable WebGL')
  }
} finally {
  await browser?.close()
  server.close()
}
