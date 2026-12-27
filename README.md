# Paredinha Store

Aplicação Next.js com PostgreSQL, Drizzle e Better Auth. O catálogo estático anterior continua em `index.html`.

**Use apenas para demonstração.** O checkout grava pedidos e reserva estoque por uma hora. Ainda faltam o catálogo real, o critério de elegibilidade baseado no nascimento e a definição do pagamento. Não há cobrança nem confirmação real de pagamento. Os relatórios usam pedidos previamente confirmados.

## Documentação

- [Escopo da V1](docs/V1-SCOPE.md), [glossário](GLOSSARY.md) e [decisão de arquitetura](docs/adr/0001-self-hosted-stack.md)
- [Orientações para agentes](AGENTS.md)

O catálogo Next.js e o estático compartilham as animações de `smoke.css`. A abertura usa `media/nevoa.mp4` e a imagem de capa `media/nevoa.jpg`. Com movimento reduzido, o banner fica estático e o vídeo não é solicitado.

## Docker na VM

1. Copie `.env.example` para `.env` e proteja o arquivo com `chmod 600 .env`.
2. Gere valores independentes para `POSTGRES_PASSWORD` e `BETTER_AUTH_SECRET` com `openssl rand -hex 32`. Defina `BETTER_AUTH_URL` com a origem HTTPS da loja. Configure `SMTP_URL` com a URL de transporte do provedor transacional, por exemplo `smtps://usuario:senha@servidor:465`, e `MAIL_FROM` com um remetente verificado. Codifique caracteres especiais nas credenciais da URL.
3. Defina `ADMIN_EMAIL` com um endereço sob seu controle e `ADMIN_PASSWORD` com uma senha exclusiva de 12 a 128 caracteres. Execute `docker compose up -d --build`. O app espera o PostgreSQL, aplica as migrações e provisiona o primeiro Administrador com email já confirmado antes de aceitar cadastros. Após o primeiro acesso, remova essas duas variáveis e recrie o serviço com `docker compose up -d app`. Alterá-las não redefine contas existentes.
4. Encaminhe HTTPS pelo proxy da VM para `127.0.0.1:3000`, preservando o cabeçalho Host. Mantenha o banco na rede interna e faça backups fora da VM. Evite registrar URLs com tokens de email nos logs do proxy.
5. Cadastre os locais antes dos produtos. Para um banco novo, use nomes adequados à loja neste exemplo.

```sh
docker compose exec db psql -U paredinha -c "INSERT INTO locations(name) VALUES ('Centro'), ('Santa Mônica');"
```

Se adicionar locais depois de cadastrar produtos, inicialize os saldos ausentes antes de liberar a retirada. A consulta preserva os saldos existentes.

```sh
docker compose exec db psql -U paredinha -c "INSERT INTO stock(product_id, location_id) SELECT p.id, l.id FROM products p CROSS JOIN locations l ON CONFLICT DO NOTHING;"
```

Entre em `/conta` para conceder acesso administrativo a Clientes com email confirmado. Em `/admin`, cadastre produtos e ajuste o saldo por local. Acompanhe os pedidos e as vendas em `/admin/pedidos`.

Para uma demonstração em banco vazio, substitua o passo 5 pela carga de dados fictícios, uma única vez.

```sh
docker compose exec -T db psql -U paredinha -v ON_ERROR_STOP=1 -1 < db/demo/stock.sql
```

## Desenvolvimento

Use Node.js 24 ou superior, PostgreSQL e um servidor SMTP. Configure as variáveis do app como acima, usando `BETTER_AUTH_URL=http://localhost:3000` e adicionando `DATABASE_URL` ao arquivo `.env` com a URL de um banco local existente.

```sh
npm ci
node --env-file=.env --import tsx db/migrate.ts
npm run dev
```

As migrações do Better Auth acompanham a configuração de conta. Os arquivos SQL numerados em `db/` são aplicados em ordem uma vez. Use `npm run build` e `npm start` para executar a versão otimizada.

## Testes

Crie um banco local exclusivo, com nome terminado em `_test`. A suíte recria o schema `paredinha_e2e` nesse banco a cada execução. O Playwright inicia o app, usa Chromium e recebe emails em um SMTP local temporário. A confirmação de pagamento e a passagem do tempo são simuladas apenas nos testes.

```sh
npm ci
npx playwright install chromium
DATABASE_URL=postgres://localhost/paredinha_test npm test
```
