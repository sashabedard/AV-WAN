import { expect, test, type Page } from '@playwright/test'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { launchApp } from './helpers'

// Shift + glisser trace le rectangle de sélection : React Flow sélectionne les nœuds puis leurs câbles en deux temps.
// Renvoyer au canvas la sélection qu'il venait d'émettre faisait boucler les deux (erreur React #185, fenêtre blanche).
async function shiftDrag(page: Page, from: { x: number; y: number }, to: { x: number; y: number }): Promise<void> {
  await page.keyboard.down('Shift')
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  for (let i = 1; i <= 20; i++) await page.mouse.move(from.x + ((to.x - from.x) * i) / 20, from.y + ((to.y - from.y) * i) / 20)
  await page.mouse.up()
  await page.keyboard.up('Shift')
}

function watchErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('crash', () => errors.push('crash'))
  return errors
}

test('Shift + glisser sur le schéma : sélectionne appareils et câbles sans planter', async () => {
  const { app, page } = await launchApp({ keepWelcome: true })
  const errors = watchErrors(page)
  try {
    await page.getByRole('dialog', { name: 'Accueil' }).getByRole('button', { name: /Projet exemple/ }).click()
    const box = (await page.locator('.react-flow__pane').boundingBox())!
    await shiftDrag(page, { x: box.x + 20, y: box.y + 20 }, { x: box.x + 620, y: box.y + 420 })
    await page.waitForTimeout(300)
    expect(errors).toEqual([])
    const selection = await page.evaluate(() => window.__avwan!.getSelection())
    expect(selection.deviceIds.length).toBeGreaterThan(0)
    expect(selection.linkIds.length).toBeGreaterThan(0)
  } finally {
    await app.close()
  }
})

test('Shift + glisser dans la vue Baies : pas de plantage', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'avwan-shift-'))
  const { app, page } = await launchApp({ keepWelcome: true })
  const errors = watchErrors(page)
  try {
    await page.getByRole('dialog', { name: 'Accueil' }).getByRole('button', { name: /Projet exemple/ }).click()
    const project = await page.evaluate(() => window.__avwan!.getProject())
    const withRack = {
      ...project,
      racks: [{ id: 'r1', name: 'BAIE-1', heightU: 12 }],
      devices: project.devices.map((d) => (d.name === 'SW-1' ? { ...d, rack: { rackId: 'r1', u: 1, heightU: 1 } } : d.name === 'MAC-1' ? { ...d, rack: { rackId: 'r1', u: 3, heightU: 2 } } : d))
    }
    const file = join(dir, 'baies.avwan')
    writeFileSync(file, `${JSON.stringify(withRack, null, 2)}\n`)
    expect(await page.evaluate((p) => window.__avwan!.openPath(p), file)).toBe(true)
    await page.evaluate(() => window.__avwan!.setView('racks'))
    await expect(page.getByTestId('device-SW-1')).toBeVisible()
    const box = (await page.locator('.react-flow__pane').boundingBox())!
    await shiftDrag(page, { x: box.x + 5, y: box.y + 5 }, { x: box.x + box.width - 5, y: box.y + box.height - 5 })
    await page.waitForTimeout(300)
    expect(errors).toEqual([])
    const selection = await page.evaluate(() => window.__avwan!.getSelection())
    expect(selection.deviceIds.length + (selection.rackIds?.length ?? 0)).toBeGreaterThan(0)
    // Shift + clic dans le vide : la sélection reste.
    await page.keyboard.down('Shift')
    await page.mouse.click(box.x + box.width - 5, box.y + box.height - 5)
    await page.keyboard.up('Shift')
    await page.waitForTimeout(200)
    expect(await page.evaluate(() => window.__avwan!.getSelection())).toEqual(selection)
  } finally {
    await app.close()
  }
})

test('Shift + clic dans le vide garde la sélection ; un clic sans Shift la vide', async () => {
  const { app, page } = await launchApp({ keepWelcome: true })
  try {
    await page.getByRole('dialog', { name: 'Accueil' }).getByRole('button', { name: /Projet exemple/ }).click()
    await page.evaluate(() => window.__avwan!.select({ deviceIds: ['ex-gw', 'ex-sw1'], linkIds: ['ex-l1'] }))
    const box = (await page.locator('.react-flow__pane').boundingBox())!
    await page.keyboard.down('Shift')
    await page.mouse.click(box.x + 20, box.y + 20)
    await page.keyboard.up('Shift')
    await page.waitForTimeout(200)
    expect(await page.evaluate(() => window.__avwan!.getSelection())).toMatchObject({ deviceIds: ['ex-gw', 'ex-sw1'], linkIds: ['ex-l1'] })
    await page.mouse.click(box.x + 20, box.y + 20)
    await page.waitForTimeout(200)
    expect(await page.evaluate(() => window.__avwan!.getSelection())).toMatchObject({ deviceIds: [], linkIds: [] })
  } finally {
    await app.close()
  }
})
