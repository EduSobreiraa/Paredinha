import { defineConfig } from "@playwright/test";

const port = Number(process.env.PORT || 3111);
const baseURL = "http://127.0.0.1:" + port;
const database = new URL(process.env.DATABASE_URL || "postgres://localhost/");
if (!/^\/\w+_test$/.test(database.pathname) || !["localhost", "127.0.0.1"].includes(database.hostname))
  throw Error("Configure DATABASE_URL com um banco local exclusivo terminado em _test.");

process.env.PGOPTIONS = "-c search_path=paredinha_e2e";

export default defineConfig({
  testDir: "./tests",
  projects: [
    { name: "loja vazia", testMatch: "empty.setup.ts" },
    { name: "loja", testMatch: "**/*.spec.ts", dependencies: ["loja vazia"] },
  ],
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  use: { baseURL },
  webServer: {
    command: "tsx tests/setup.ts && npm run dev -- --hostname 127.0.0.1 --port " + port,
    url: baseURL + "/conta",
    env: {
      BETTER_AUTH_URL: baseURL,
      BETTER_AUTH_SECRET: crypto.randomUUID(),
      ADMIN_EMAIL: "admin@example.com",
      ADMIN_PASSWORD: "Test-store-123",
      SMTP_URL: "smtp://127.0.0.1:" + (port + 10000),
      MAIL_FROM: "loja@example.com",
    },
  },
});
