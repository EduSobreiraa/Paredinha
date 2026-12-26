import { expect, test } from "@playwright/test"
import { loginAdmin } from "./helpers"

test("Administrador cadastra Produto com saldo inicial zero em cada Local de estoque", async ({ page }) => {
  await loginAdmin(page)
  await page.goto("/admin")
  const form = page.getByRole("form", { name: "Novo produto" })
  await form.getByLabel("Nome").fill("Íris")
  await form.getByLabel("Descrição").fill("Azul")
  await form.getByLabel("Preço").fill("15,50")
  await form.getByRole("button", { name: "Cadastrar" }).click()
  const product = page.getByRole("article", { name: "Íris" })
  await expect(product).toContainText("Centro · 0")
  await expect(product).toContainText("Santa Mônica · 0")

  await product.getByText("Editar produto").click()
  await product.getByLabel("Preço").fill("18.90")
  await product.getByLabel("Nome").fill("Íris Azul")
  await product.getByText("Salvar").click()
  await expect(page.getByRole("article", { name: "Íris Azul" })).toContainText(/18,90/)
})

test("Ajuste de estoque mantém o saldo anterior e o motivo", async ({ page }) => {
  await loginAdmin(page)
  await page.goto("/admin")
  const product = page.getByRole("article", { name: "Wave Navy" })
  await product.getByText("Centro · 3").click()
  await product.getByLabel("Novo saldo").first().fill("9")
  await product.getByLabel("Motivo").first().fill("Contagem semanal")
  await product.getByRole("button", { name: "Ajustar" }).click()
  await expect(product).toContainText("Centro · 9")
  await expect(product).toContainText("Centro · 3 → 9 · Contagem semanal")
})

test("Transferência de estoque exige saldo disponível e mantém o total", async ({ page }) => {
  await loginAdmin(page)
  await page.goto("/admin")
  const product = page.getByRole("article", { name: "Core Smoke" })
  const origin = product.getByText("Centro · 3")
  await origin.click()
  await product.getByLabel("Transferir unidades").first().fill("4")
  await product.getByRole("button", { name: "Transferir" }).click()
  await expect(page.getByRole("main").getByRole("alert")).toContainText("saldo")
  if (!(await product.getByRole("button", { name: "Transferir" }).isVisible())) await origin.click()
  await product.getByLabel("Transferir unidades").first().fill("2")
  await product.getByRole("button", { name: "Transferir" }).click()
  await expect(product).toContainText("Centro · 1")
  await expect(product).toContainText("Santa Mônica · 4")
})

test("Produto arquivado permanece no painel com seu saldo", async ({ page }) => {
  await loginAdmin(page)
  await page.goto("/admin")
  const product = page.getByRole("article", { name: "Line Silver" })
  await product.getByText("Editar produto").click()
  await product.getByRole("button", { name: "Arquivar" }).click()
  await expect(product).toContainText("Arquivado")
  await expect(product).toContainText("Centro · 3")
})
