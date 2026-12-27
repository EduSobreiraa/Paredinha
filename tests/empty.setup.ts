import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { Client } from "pg";
import { loginAdmin } from "./helpers";

test("sem local de estoque o painel orienta antes de cadastrar produtos", async ({ page }) => {
  await loginAdmin(page);
  await page.goto("/admin");
  await expect(page.getByRole("main")).toContainText("Cadastre um local de estoque", { timeout: 3000 });
  await expect(page.getByRole("form", { name: "Novo produto" })).toHaveCount(0);
});

test.afterAll(async () => {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    await client.query("INSERT INTO products(name,description,price) VALUES ('Caderno','Capa dura',1200)");
    await client.query(readFileSync("db/demo/stock.sql", "utf8"));
  } finally {
    await client.end();
  }
});
