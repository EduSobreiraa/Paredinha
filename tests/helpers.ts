import { expect, type Page } from "@playwright/test";
import { SMTPServer } from "smtp-server";

export async function followEmail(page: Page, send: () => Promise<void>, follow = true) {
  let link = "";
  const smtp = new SMTPServer({
    disabledCommands: ["AUTH", "STARTTLS"],
    onData(stream, _, done) {
      let data = "";
      stream.on("data", chunk => data += chunk);
      stream.on("end", () => {
        const body = data.split("\r\n\r\n").slice(1).join("\n");
        const text = /transfer-encoding: base64/i.test(data)
          ? Buffer.from(body, "base64").toString()
          : body.replace(/=\r?\n/g, "").replace(/=3D/g, "=");
        link = text.match(/https?:\/\/\S+/)?.[0] || "";
        done();
      });
    },
  });
  await new Promise<void>(resolve => smtp.listen(Number(process.env.PORT || 3111) + 10000, "127.0.0.1", resolve));
  try {
    await send();
    await expect.poll(() => link).toBeTruthy();
    if (follow) await page.goto(link);
  } finally {
    smtp.close();
  }
}

export async function register(page: Page, email: string, verify = true) {
  await page.goto("/conta");
  await page.getByRole("link", { name: "Criar conta" }).click();
  await page.getByLabel("Nome completo").fill("Ana Souza");
  await page.getByLabel("Telefone").fill("75999999999");
  await page.getByLabel("Endereço").fill("Rua A, 123");
  await page.getByLabel("Cidade").fill("Feira de Santana");
  await page.getByLabel("Data de nascimento").fill("1995-01-01");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Senha").fill("Test-store-123");
  const send = async () => {
    await page.getByRole("button", { name: "Criar conta" }).click();
    await expect(page.getByText("Confira seu email")).toBeVisible();
  };
  await followEmail(page, send, verify);
}

export async function login(page: Page, email: string, password = "Test-store-123") {
  await page.goto("/conta");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Senha").fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByRole("button", { name: "Sair" })).toBeVisible();
}

export const loginAdmin = (page: Page) => login(page, "admin@example.com");

export async function logout(page: Page) {
  await page.goto("/conta");
  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page.getByRole("button", { name: "Entrar" })).toBeVisible();
}
