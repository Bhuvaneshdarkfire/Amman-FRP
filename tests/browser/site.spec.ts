import { test, expect } from '@playwright/test'

test('material colours, inspection, and mobile framing', async ({ page }, info) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/')
  const model = page.locator('.hero-render .model-viewer')
  await model.scrollIntoViewIfNeeded()
  await expect(model.locator('canvas')).toBeVisible({ timeout: 30000 })
  await model.getByRole('button', { name: 'Engineering blue', exact: true }).click()
  await expect(model.getByRole('button', { name: 'Engineering blue', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(model.locator('.model-controls small')).toContainText('Engineering blue')
  await model.getByRole('button', { name: 'Explore layers', exact: true }).click()
  await expect(model.getByRole('button', { name: 'Assemble', exact: true })).toBeVisible()
  await model.getByRole('button', { name: 'Rotate model right', exact: true }).click()
  await page.screenshot({ path: `/tmp/opencode/amman-${info.project.name}-roof.png`, fullPage: false })
  if (info.project.name === 'mobile') {
    const bounds = await model.locator('canvas').boundingBox()
    const start = await page.evaluate(() => window.scrollY)
    const session = await page.context().newCDPSession(page)
    if (bounds) await session.send('Input.synthesizeScrollGesture', { x: Math.round(bounds.x + bounds.width / 2), y: Math.round(bounds.y + bounds.height / 2), yDistance: -180, gestureSourceType: 'touch' })
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(start + 50)
    await session.detach()
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await page.goto('/products/frp-doors')
  const door = page.locator('.product-model-section')
  await door.scrollIntoViewIfNeeded()
  await door.getByRole('button', { name: 'Open door', exact: true }).click()
  await expect(door.getByRole('button', { name: 'Close door', exact: true })).toBeVisible()
  await expect(door.locator('canvas')).toBeVisible()
  await page.screenshot({ path: `/tmp/opencode/amman-${info.project.name}-door.png` })
  expect(errors).toEqual([])
})

test('public routes, mobile menu and gallery preview', async ({ page }, info) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  for (const route of ['/about', '/products', '/products/frp-roofing-sheets', '/products/frp-linings', '/applications', '/gallery', '/contact', '/privacy-policy']) {
    await page.goto(route)
    await expect(page.locator('main h1')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  }
  if (info.project.name === 'mobile') {
    await page.getByRole('button', { name: 'Open navigation' }).click()
    await page.locator('.mobile-nav').getByRole('link', { name: 'Gallery', exact: true }).click()
    await expect(page).toHaveURL(/\/gallery/)
  } else await page.goto('/gallery')
  await page.getByRole('button', { name: 'FRP Doors', exact: true }).click()
  await expect(page.locator('.gallery-masonry figure')).toHaveCount(1)
  await page.getByRole('button', { name: 'View FRP Doors' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).not.toBeVisible()
  await page.goto('/missing-page')
  await expect(page.locator('main')).toContainText('404 / ROUTE NOT FOUND')
  expect(errors).toEqual([])
})

test('estimation switching clears irrelevant fields and opens correct WhatsApp preview', async ({ page }) => {
  await page.goto('/estimation')
  await page.getByLabel('Your name', { exact: true }).fill('Ravi Kumar')
  await page.getByLabel('Mobile number', { exact: true }).fill('9876543210')
  await page.getByLabel('Project location', { exact: true }).fill('Chennai')
  await page.getByLabel('Sheet length', { exact: true }).fill('10')
  await page.getByLabel('Roof width', { exact: true }).fill('10')
  await page.getByRole('button', { name: 'Review WhatsApp enquiry' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('9.29 m²')
  const href = await dialog.getByRole('link', { name: 'Open WhatsApp' }).getAttribute('href')
  expect(href).toMatch(/^https:\/\/wa.me\/919345988469\?text=/)
  await page.keyboard.press('Escape')
  await expect(dialog).not.toBeVisible()
  await page.getByRole('combobox', { name: 'Product category', exact: true }).selectOption('FRP Linings')
  await page.getByLabel('Approximate area', { exact: true }).fill('15')
  await page.getByLabel('Surface or equipment', { exact: true }).fill('Storage tank')
  await page.getByRole('button', { name: 'Review WhatsApp enquiry' }).click()
  await expect(dialog).toContainText('15.00 m²')
  await expect(dialog.locator('pre')).not.toContainText('Length:')
  await expect(dialog.locator('pre')).toContainText('Storage tank')
})

test('application selection and reduced-motion fallback', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.locator('.hero-render .model-fallback')).toBeVisible()
  await page.getByRole('button', { name: /Bathrooms & offices/ }).click()
  await expect(page.locator('.application-annotation b')).toHaveText('FRP Doors')
  await expect(page.locator('.application-annotation a')).toHaveAttribute('href', '/products/frp-doors')
  await page.goto('/admin/dashboard')
  await expect(page).toHaveURL(/\/admin\/login/)
})

test('all colour combinations work and persist on mobile and desktop', async ({ page }, info) => {
  await page.goto('/')
  for (const [name, id, color] of [
    ['Cobalt blue', 'cobalt', 'rgb(36, 89, 166)'],
    ['Terracotta', 'terracotta', 'rgb(161, 73, 49)'],
    ['Ocean teal', 'ocean', 'rgb(8, 125, 136)'],
  ]) {
    await page.getByRole('button', { name: 'Choose website colours' }).click()
    await page.getByRole('group', { name: 'Website colour combinations' }).getByRole('button', { name: new RegExp(name) }).click()
    await expect(page.locator('html')).toHaveAttribute('data-palette', id)
    await expect(page.locator('.hero-links .button-teal')).toHaveCSS('background-color', color)
    await page.screenshot({ path: `/tmp/opencode/amman-${info.project.name}-${id}.png` })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'ocean')
  await page.getByRole('button', { name: 'Choose website colours' }).click()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('group', { name: 'Website colour combinations' })).not.toBeVisible()
})
