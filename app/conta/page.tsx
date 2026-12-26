import { currentUser } from "@/lib/session";
import { Panel } from "../panel";
import { AuthForm } from "./forms";

type Props = { searchParams: Promise<{ cadastro?: string }> };

export default async function Account({ searchParams }: Props) {
  const user = await currentUser();
  const { cadastro } = await searchParams;
  return <Panel user={user}>
    <div className="account">
      {user ? <>
        <h1>{user.name}</h1>
        <p>{user.email}</p>
        {user.emailVerified ? <p role="status">Email confirmado</p> : <>
          <p>Confira seu email e confirme a conta para concluir o checkout.</p>
          <AuthForm path="send-verification-email" email={user.email} />
        </>}
        {user.address && <p>{user.address} · {user.city}</p>}
        <a href="/checkout">Voltar ao checkout</a>
        <AuthForm path="sign-out" />
      </> : cadastro ? <>
        <h1>Criar conta</h1>
        <AuthForm path="sign-up/email" />
        <a href="/conta">Já tenho conta</a>
      </> : <>
        <h1>Minha conta</h1>
        <AuthForm path="sign-in/email" />
        <a href="/conta?cadastro=1">Criar conta</a>
      </>}
    </div>
  </Panel>;
}
