import { test, expect } from "@playwright/test";
import { register, login, logout } from "./helpers";

test("Cliente confirma o email e volta a entrar sem acesso administrativo", async ({ page }) => {

  const email = "ana@example.com";
  await register(page, email);
  await expect(page.getByText("Email confirmado")).toBeVisible();
  await logout(page);
  await login(page, email);
  await expect(page.getByText("Rua A, 123", { exact: false })).toBeVisible();
  await expect(page.getByRole("link", { name: "Estoque" })).toHaveCount(0);
});
