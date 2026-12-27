import { expect, test } from '@playwright/test'

test('favoritos e sacola persistem e mostram o preço antes do checkout', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Favoritar Luna Violet' }).click()
  await page.reload()
  await page.getByRole('button', { name: 'Favoritos' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Ver Luna Violet' }).click()
  await dialog.getByRole('button', { name: 'Adicionar à sacola' }).click()
  await page.reload()
  await page.getByRole('button', { name: 'Sacola' }).click()
  await expect(dialog).toContainText('69,90')
  await dialog.getByRole('link', { name: 'Revisar pedido' }).click()
  await expect(page).toHaveURL(/\/checkout/)
})

test('Produto sem foto não herda imagem nem cor da coleção de demonstração', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Ver Caderno' })).toContainText('Sem foto')
  await page.getByRole('button', { name: 'Buscar produtos' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Nome ou cor').fill('azul')
  await expect(dialog.getByRole('button', {name:'Ver Pulse Blue'})).toBeVisible()
  await expect(dialog.getByRole('button', {name:'Ver Caderno'})).toHaveCount(0)
})

test('nome acessível de cada produto inclui o nome e o preço visíveis', async ({page}) => {
  await page.goto('/')
  const cards = page.getByRole('article')
  await expect(cards.first()).toBeVisible()
  for (const card of await cards.all()) {
    const product = card.getByRole('button').first()
    const label = await product.locator('span').textContent()
    expect(label).toMatch(/\sR\$/)
    await expect(product).toHaveAccessibleName('Ver ' + label)
  }
})
