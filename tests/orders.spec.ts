import { expect, test, type Page } from '@playwright/test'
import { Client } from 'pg'
import { loginAdmin, logout, register } from './helpers'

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
  await expect(item.getByText('Centro · ' + centro, {exact:true})).toBeVisible()
  await expect(item.getByText('Santa Mônica · ' + santa, {exact:true})).toBeVisible()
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
  const item = page.getByRole('article', {name:'Axis Black'})
  async function adjustSanta(quantity: string) {
    await page.goto('/admin')
    await item.getByText(/^Santa Mônica · \d+$/).click()
    await item.getByLabel('Novo saldo').last().fill(quantity)
    await item.getByLabel('Motivo').last().fill('Inventário')
    await item.getByRole('button', {name:'Ajustar'}).click()
  }
  await adjustSanta('2147483646')
  await expect(page.getByRole('main').getByRole('alert')).toContainText('saldo')
  await adjustSanta('2147483645')
  await expect(item.getByText('Santa Mônica · 2147483645')).toBeVisible()
  await page.goto('/admin')
  await item.getByText('Centro · 3').click()
  await item.getByLabel('Transferir unidades').first().fill('1')
  await item.getByRole('button', {name:'Transferir'}).click()
  await expect(page.getByRole('main').getByRole('alert')).toContainText('saldo')
  await simulate(id,'expiration')
  await balance(page, 3, 2147483647)
  await adjustSanta('2')
  await expect(item.getByText('Santa Mônica · 2', {exact:true})).toBeVisible()
  await balance(page, 3, 2)
  await page.goto('/pedidos')
  await expect(page.getByText(/Expirado/)).toBeVisible()
})

test('Cliente sem email confirmado não pode criar pedido', async ({page}) => {
  await register(page, 'sem-confirmacao@example.com', false)
  await review(page, 1)
  await expect(page.getByText('Confirme seu email para concluir o pedido.')).toBeVisible()
  await expect(page.getByRole('button', {name:'Criar pedido'})).toHaveCount(0)
})

test('Cliente cancela o próprio pedido e só o Administrador pode cancelar o de outro Cliente', async ({page}) => {
  await register(page, 'comprador@example.com')
  const first = await pickup(page)
  await page.getByRole('button', {name:'Cancelar pedido'}).click()
  await expect(page.getByText(`Pedido #${first} · Cancelado`)).toBeVisible()

  const second = await pickup(page)
  const account = await page.context().newPage()
  await logout(account)
  await register(account, 'outro@example.com')
  await account.goto('/pedidos')
  await expect(account.getByText('Nenhum pedido.')).toBeVisible()
  await expect(account.getByRole('article')).toHaveCount(0)
  // A aba antiga ainda mostra o formulário, mas a sessão já é de outro Cliente.
  await page.getByRole('button', {name:'Cancelar pedido'}).click()
  await expect(page.getByText('Nenhum pedido.')).toBeVisible()

  await logout(account)
  await loginAdmin(account)
  await account.goto('/admin/pedidos')
  const order = account.getByRole('article').filter({hasText:`Pedido #${second} ·`})
  await expect(order).toContainText('comprador@example.com')
  await order.getByRole('button', {name:'Cancelar pedido'}).click()
  await expect(order).toContainText('Cancelado')
  await balance(account, 3, 2)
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

test('troca de conta em outra aba exige nova revisão antes de criar o pedido', async ({page}) => {
  await register(page, 'primeira@example.com')
  await review(page, 1)
  await page.getByLabel('Endereço').fill('Rua da primeira conta, 10')
  const other = await page.context().newPage()
  await logout(other)
  await register(other, 'segunda@example.com')
  await page.getByRole('button', {name:'Criar pedido'}).click()
  await expect(page.getByRole('main').getByRole('alert')).toContainText('A conta mudou', {timeout:3000})
  await other.goto('/pedidos')
  await expect(other.getByText('Nenhum pedido.')).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('Endereço')).toHaveValue('Rua A, 123')
})

test('renomear o produto sem mudar o preço exige nova revisão', async ({page}) => {
  await loginAdmin(page)
  await review(page, 1)
  const admin = await page.context().newPage()
  await admin.goto('/admin')
  const item = admin.getByRole('article', {name:'Axis Black'})
  await item.getByText('Editar produto').click()
  await item.getByLabel('Nome').fill('Axis Novo')
  await item.getByText('Salvar').click()
  await expect(admin.getByRole('heading', {name:'Axis Novo'})).toBeVisible()
  await page.getByLabel('Endereço').fill('Rua A, 123')
  await page.getByRole('button', {name:'Criar pedido'}).click()
  await expect(page.getByRole('main').getByRole('alert')).toContainText('O catálogo mudou', {timeout:3000})
  await page.reload()
  await expect(page.getByText(/Axis Novo/)).toBeVisible()
})

test('totais preservam centavos no limite de preço e quantidade', async ({page}) => {
  await loginAdmin(page)
  await page.goto('/admin')
  const product = page.getByRole('article', {name:'Caderno'})
  await product.getByText('Editar produto').click()
  await product.getByLabel('Preço').fill('21474836,47')
  await product.getByText('Salvar').click()
  await expect(product).toContainText('21474836,47')
  await product.getByText('Centro · 3').click()
  await product.getByLabel('Novo saldo').first().fill('2147483647')
  await product.getByLabel('Motivo').first().fill('Teste de limite')
  await product.getByRole('button', {name:'Ajustar'}).click()
  await expect(product).toContainText('Centro · 2147483647')
  // Simula uma sacola persistida sem exigir bilhões de cliques.
  await page.evaluate(() => localStorage.setItem('paredinha', JSON.stringify([{name:'Caderno',qty:2147483647}])))
  await page.goto('/')
  await page.getByRole('button', {name:'Sacola'}).click()
  const amount = '46.116.860.141.324.206,09'
  await expect(page.getByRole('dialog')).toContainText(amount, {timeout:2000})
  await page.getByText('Revisar pedido').click()
  await expect(page.getByText(amount, {exact:false})).toHaveCount(2)
  await page.getByLabel('Como receber').selectOption({label:'Retirada · Centro'})
  await page.getByRole('button', {name:'Criar pedido'}).click()
  await expect(page.getByRole('article').filter({hasText:'Caderno'})).toContainText(amount)
})

test('duas abas disputam as últimas duas unidades sem duplicar a reserva', async ({page}) => {
  await loginAdmin(page)
  const other = await page.context().newPage()
  await page.goto('/')
  await page.getByRole('button', {name:'Ver Luna Violet'}).click()
  await page.getByText('Adicionar à sacola').click()
  await page.getByLabel('Adicionar uma unidade de Luna Violet').click()
  const tabs = [page, other]
  await Promise.all(tabs.map(async tab => {
    await tab.goto('/checkout')
    await tab.getByLabel('Como receber').selectOption({label:'Retirada · Santa Mônica'})
  }))
  await Promise.all(tabs.map(tab => tab.getByRole('button', {name:'Criar pedido'}).click()))
  await Promise.all(tabs.map(tab => tab.locator('main [role=alert], main article').first().waitFor()))
  const pending = tabs.filter(tab => tab.url().endsWith('/pedidos'))
  expect(pending).toHaveLength(1)
  const refused = pending[0] === page ? other : page
  await expect(refused.getByRole('main').getByRole('alert')).toContainText('Estoque insuficiente')
  const order = pending[0].getByRole('article').filter({hasText:'Luna Violet'})
  await order.getByText('Cancelar pedido').click()
  await expect(order).toContainText('Cancelado')
  await pending[0].goto('/admin')
  await expect(pending[0].getByRole('article', {name:'Luna Violet'})).toContainText('Santa Mônica · 2')
})
