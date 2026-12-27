import { existsSync, readFileSync } from "node:fs";
import { Pool } from "pg";

const database = new URL(process.env.DATABASE_URL!);
if (!/^\/\w+_test$/.test(database.pathname) || !["localhost", "127.0.0.1"].includes(database.hostname) || database.search || process.env.PGOPTIONS !== "-c search_path=paredinha_e2e")
  throw Error("Use um banco local exclusivo terminado em _test.");
const pool = new Pool({ connectionString: database.href });
await pool.query("DROP SCHEMA IF EXISTS paredinha_e2e CASCADE; CREATE SCHEMA paredinha_e2e");
await import("../db/migrate");
await pool.query("INSERT INTO products(name,description,price) VALUES ('Caderno','Capa dura',1200)");
if (existsSync("db/demo/stock.sql")) await pool.query(readFileSync("db/demo/stock.sql", "utf8"));
await pool.end();
