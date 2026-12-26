import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import nodemailer from "nodemailer";
import { pool } from "./db";

async function send(to: string, subject: string, url: string) {
  if (!process.env.SMTP_URL || !process.env.MAIL_FROM) throw Error("SMTP não configurado");
  await nodemailer.createTransport(process.env.SMTP_URL).sendMail({
    from: process.env.MAIL_FROM, to, subject,
    text: `Paredinha Store • ${subject}\n\n${url}\n`,
    textEncoding: "base64",
  });
}

const field = { type: "string", required: true } as const;

export const auth = betterAuth({
  database: pool,
  user: {
    additionalFields: {
      address: field, city: field, birthDate: field, phone: field,
      admin: { type: "boolean", input: false, defaultValue: false, required: true },
    },
  },
  databaseHooks: {
    user: { create: { before: async user => {
      const { name, address, city, phone, birthDate } = user;
      if (![name, address, city, phone].every(v => typeof v === "string" && v.trim() && v.length <= 300)
          || typeof birthDate !== "string" || !/^\d{4}-\d\d-\d\d$/.test(birthDate)
          || !Number.isFinite(Date.parse(birthDate)) || Date.parse(birthDate) > Date.now()
          || new Date(birthDate).toISOString().slice(0, 10) !== birthDate)
        throw new APIError("BAD_REQUEST", { message: "Confira os dados do cadastro." });
      if (!(await pool.query('SELECT 1 FROM "user" WHERE admin LIMIT 1')).rowCount)
        throw new APIError("FORBIDDEN");
    } } },
  },
  emailAndPassword: {
    enabled: true, revokeSessionsOnPasswordReset: true,
    sendResetPassword: ({ user, url }) => send(user.email, "Redefinir senha", url),
  },
  emailVerification: {
    sendOnSignUp: true,
    sendVerificationEmail: ({ user, url }) => send(user.email, "Confirmar email", url),
  },
});
