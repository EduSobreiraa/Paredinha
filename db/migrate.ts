import { readFile, readdir } from "node:fs/promises";
import { hashPassword } from "better-auth/crypto";
import { getMigrations } from "better-auth/db/migration";
import { auth } from "../lib/auth";
import { pool } from "../lib/db";

if (!process.env.DATABASE_URL) throw Error("Configure DATABASE_URL");
await (await getMigrations(auth.options)).runMigrations();
const client = await pool.connect();
try {
  await client.query("BEGIN");
  await client.query("CREATE TABLE IF NOT EXISTS migrations (file text PRIMARY KEY)");
  for (const file of (await readdir("db")).filter(f => f.endsWith(".sql")).sort()) {
    if ((await client.query("INSERT INTO migrations VALUES ($1) ON CONFLICT DO NOTHING", [file])).rowCount)
      await client.query(await readFile("db/" + file, "utf8"));
  }
  if (!(await client.query('SELECT 1 FROM "user" WHERE admin LIMIT 1')).rowCount) {
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;
    if (!email || !/^\S+@\S+\.\S+$/.test(email) || !password || password.length < 12 || password.length > 128)
      throw Error("Configure ADMIN_EMAIL e ADMIN_PASSWORD (12–128 caracteres)");
    const id = crypto.randomUUID();
    await client.query(`INSERT INTO "user"
      (id, name, email, "emailVerified", admin, address, city, phone, "birthDate", "createdAt", "updatedAt")
      VALUES ($1, 'Administrador', $2, true, true, '', '', '', '', now(), now())`, [id, email]);
    await client.query(`INSERT INTO account
      (id, "accountId", "userId", "providerId", password, "createdAt", "updatedAt")
      VALUES ($1, $2, $2, 'credential', $3, now(), now())`, [crypto.randomUUID(), id, await hashPassword(password)]);
  }
  await client.query("COMMIT");
} catch (error) {
  await client.query("ROLLBACK");
  throw error;
} finally {
  client.release();
  await pool.end();
}
