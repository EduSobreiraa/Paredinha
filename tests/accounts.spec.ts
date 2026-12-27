import { test, expect } from "@playwright/test";
import { register, login, logout, followEmail, loginAdmin } from "./helpers";

test("Cliente confirma o email e volta a entrar sem acesso administrativo", async ({ page }) => {

  const email = "ana@example.com";
  await register(page, email);
  await expect(page.getByText("Email confirmado")).toBeVisible();
  await logout(page);
  await login(page, email);
  await expect(page.getByText("Rua A, 123", { exact: false })).toBeVisible();
  await expect(page.getByRole("link", { name: "Estoque" })).toHaveCount(0);
});

test("Cliente recupera o acesso pelo link recebido por email", async ({ page }) => {
  const email = "recuperar@example.com";
  await register(page, email);
  await logout(page);
  await page.getByRole("link", { name: "Esqueci minha senha" }).click();
  await page.getByLabel("Email").fill(email);
  await followEmail(page, async () => {
    await page.getByRole("button", { name: "Enviar link" }).click();
    await expect(page.getByText(/Se o email estiver cadastrado/)).toBeVisible();
  });
  await page.getByLabel("Nova senha").fill("Senha-alterada-123");
  await page.getByRole("button", { name: "Redefinir senha" }).click();
  await expect(page.getByRole("button", { name: "Entrar" })).toBeVisible();
  await login(page, email, "Senha-alterada-123");
});

test("Administrador concede o papel a um Cliente com email confirmado", async ({ page }) => {
  const email = "estoque@example.com";
  await register(page, email);
  await logout(page);
  await loginAdmin(page);
  await page.getByRole("link", { name: "Estoque" }).click();
  await expect(page.getByRole("heading", { name: "Produtos e estoque" })).toBeVisible();
  await expect(page.getByText("Administradores")).toHaveCount(0);
  await page.getByRole("link", { name: "Minha conta" }).click();
  await page.getByLabel("Email do Cliente").fill(email);
  await page.getByRole("button", { name: "Conceder acesso administrativo" }).click();
  await expect(page.getByText("Acesso concedido.")).toBeVisible();
  await logout(page);
  await login(page, email);
  await expect(page.getByRole("link", { name: "Estoque" })).toBeVisible();
});
