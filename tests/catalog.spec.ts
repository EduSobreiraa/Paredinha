import { expect, test } from '@playwright/test'

test('favoritos e sacola persistem e mostram o preço antes do checkout', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Favoritar Line Silver' }).click()
  await page.reload()
  await page.getByRole('button', { name: 'Favoritos' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Ver Line Silver' }).click()
  await dialog.getByRole('button', { name: 'Adicionar à sacola' }).click()
  await page.reload()
  await page.getByRole('button', { name: 'Sacola' }).click()
  await expect(dialog).toContainText('79,90')
  await dialog.getByRole('link', { name: 'Revisar pedido' }).click()
  await expect(page).toHaveURL(/\/checkout/)
})
