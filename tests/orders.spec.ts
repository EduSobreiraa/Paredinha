import { expect, test, type Page } from '@playwright/test'
import { loginAdmin } from './helpers'

async function review(page: Page, qty: number) {
  await page.goto('/')
  await page.getByRole('button', { name: 'Ver Axis Black' }).click()
  await page.getByRole('button', { name: 'Adicionar à sacola' }).click()
  for (let i=1; i<qty; i++) await page.getByLabel('Adicionar uma unidade de Axis Black').click()
  await page.getByRole('link', { name: 'Revisar pedido' }).click()
}

test('retirada exige saldo local, entrega combina locais e guarda o endereço', async ({ page }) => {
  await review(page, 4)
  await expect(page.getByText('Entre na sua conta para concluir o pedido.')).toBeVisible()
  await loginAdmin(page)
  await page.goto('/checkout')
  await expect(page.getByText(/Total.*239,60/)).toBeVisible()
  await page.getByLabel('Como receber').selectOption({ label: 'Retirada · Centro' })
  await page.getByRole('button', { name: 'Criar pedido' }).click()
  await expect(page.getByRole('main').getByRole('alert')).toContainText('Estoque insuficiente')
  await page.getByLabel('Como receber').selectOption('delivery')
  await page.getByLabel('Endereço').fill('Rua Nova, 33')
  await page.getByLabel('Cidade').fill('Salvador')
  await page.getByRole('button', { name: 'Criar pedido' }).click()
  await expect(page.getByRole('main').getByRole('alert')).toContainText('Feira de Santana')
  await page.getByLabel('Cidade').fill('Feira de Santana')
  await page.getByRole('button', { name: 'Criar pedido' }).click()
  await expect(page.getByText(/Pendente/)).toBeVisible()
  await expect(page.getByText(/Rua Nova, 33/)).toBeVisible()
})
