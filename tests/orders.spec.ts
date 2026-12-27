import { expect, test, type Page } from '@playwright/test'
import { Client } from 'pg'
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

  await balance(page, 0, 1)
  await page.goto('/pedidos')
  await page.getByRole('button', {name:'Cancelar pedido'}).click()
  await expect(page.getByText(/Cancelado/)).toBeVisible()
  await balance(page, 3, 2)
})

async function balance(page:Page, centro:number, santa:number) {
  await page.goto('/admin')
  const item = page.getByRole('article',{name:'Axis Black'})
  await expect(item.getByText('Centro · ' + centro)).toBeVisible()
  await expect(item.getByText('Santa Mônica · ' + santa)).toBeVisible()
}

async function pickup(page:Page) {
  await review(page, 2)
  await page.getByLabel('Como receber').selectOption({label:'Retirada · Santa Mônica'})
  await page.getByRole('button',{name:'Criar pedido'}).click()
  const pending = page.getByRole('heading',{name:/Pendente/})
  await expect(pending).toBeVisible()
  return Number((await pending.innerText()).match(/#(\d+)/)![1])
}

async function simulate(id:number, event:'expiration'|'payment') {
  const client = new Client({connectionString:process.env.DATABASE_URL})
  await client.connect()
  try {
    await client.query(event === 'expiration'
      ? "UPDATE orders SET created_at = now() - interval '1 hour' WHERE id = $1"
      : "UPDATE orders SET status = 'confirmed', confirmed_at = '2026-02-02 01:00+00' WHERE id = $1 AND status = 'pending'", [id])
  } finally { await client.end() }
}

test('expiração devolve a reserva ao local de retirada', async ({page}) => {
  await loginAdmin(page)
  const id = await pickup(page)
  await balance(page, 3, 0)
  await simulate(id,'expiration')
  await balance(page, 3, 2)
  await page.goto('/pedidos')
  await expect(page.getByText(/Expirado/)).toBeVisible()
})

test('vendas pela data de confirmação na Bahia e registro de retirada', async ({page}) => {
  await loginAdmin(page)
  const id = await pickup(page)
  await page.goto('/admin/pedidos')
  await expect(page.getByText('Pedidos confirmados · 0')).toBeVisible()
  await simulate(id,'payment')
  await page.reload()
  await expect(page.getByText('Pedidos confirmados · 1')).toBeVisible()
  await expect(page.getByText('Unidades vendidas · 2')).toBeVisible()
  await expect(page.getByText('Mais vendido · Axis Black (2)')).toBeVisible()
  await page.getByLabel('De', {exact:true}).fill('2026-02-02')
  await page.getByRole('button',{name:'Filtrar vendas'}).click()
  await expect(page.getByText('Pedidos confirmados · 0')).toBeVisible()
  await page.getByLabel('De', {exact:true}).fill('2026-02-01')
  await page.getByLabel('Até').fill('2026-02-01')
  await page.getByRole('button',{name:'Filtrar vendas'}).click()
  await page.getByRole('button',{name:'Registrar retirada'}).click()
  await expect(page.getByText('Pedidos confirmados · 1')).toBeVisible()
  await page.goto('/pedidos')
  await expect(page.getByText(/Retirado/)).toBeVisible()
})
