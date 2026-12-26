"use client";

import { useState } from "react";

const labels = {
  "sign-in/email": "Entrar",
  "sign-up/email": "Criar conta",
  "send-verification-email": "Reenviar confirmação",
  "request-password-reset": "Enviar link",
  "reset-password": "Redefinir senha",
  "sign-out": "Sair",
};

export function AuthForm({ path, email, token }: { path: keyof typeof labels; email?: string; token?: string }) {
  const [message, setMessage] = useState("");
  const signup = path === "sign-up/email";
  const credentials = signup || path === "sign-in/email";
  return <form action={async form => {
    const data = Object.fromEntries(form);
    setMessage("Aguarde…");
    try {
      const response = await fetch("/api/auth/" + path, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, token, ...data, redirectTo: "/conta", callbackURL: "/conta" }),
      });
      if (!response.ok) {
        setMessage("Não foi possível continuar. Confira seus dados e tente novamente.");
      } else if (path === "request-password-reset") {
        setMessage("Se o email estiver cadastrado, você receberá um link para redefinir a senha.");
      } else if (path === "send-verification-email") {
        setMessage("Confira seu email.");
      } else {
        location.assign("/conta");
      }
    } catch {
      setMessage("Falha de conexão. Tente novamente.");
    }
  }}>
    {signup && <>
      <label>Nome completo<input required name="name" autoComplete="name" /></label>
      <label>Telefone<input required name="phone" type="tel" autoComplete="tel" /></label>
      <label>Endereço<input required name="address" autoComplete="street-address" /></label>
      <label>Cidade<input required name="city" autoComplete="address-level2" /></label>
      <label>Data de nascimento<input required name="birthDate" type="date" autoComplete="bday" /></label>
    </>}
    {(credentials || path === "request-password-reset") &&
      <label>Email<input required name="email" type="email" autoComplete="email" /></label>
    }
    {path === "reset-password" && <label>Nova senha<input required name="newPassword" type="password" minLength={8} maxLength={128} autoComplete="new-password" /></label>}
    {credentials && <label>Senha<input required name="password" type="password" minLength={8} maxLength={128}
          autoComplete={signup ? "new-password" : "current-password"} /></label>
    }
    <button disabled={message === "Aguarde…"}>{labels[path]}</button>
    {message && <span role="status">{message}</span>}
  </form>;
}
