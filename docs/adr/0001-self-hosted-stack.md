# Stack auto-hospedada na Oracle VM

Decidimos usar Next.js com TypeScript, PostgreSQL com Drizzle e Better Auth, rodando app e banco na mesma VM Oracle via Docker. Confirmação de conta e redefinição de senha usarão um serviço transacional de email externo; o fornecedor ainda será escolhido. Essa escolha mantém a operação principal sob nosso controle e usa PostgreSQL portátil; o custo é operar a instância, os backups e a disponibilidade por conta própria.
