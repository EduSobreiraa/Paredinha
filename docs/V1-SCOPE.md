# Escopo inicial da Paredinha Store

Este documento registra o escopo funcional acordado para a V1. Os itens exibidos hoje no catálogo são placeholders; o catálogo real será definido depois.

## Stack e hospedagem

- Next.js com TypeScript.
- PostgreSQL com Drizzle e Better Auth.
- App e banco na mesma VM Oracle, executados com Docker.
- Confirmação de conta e recuperação de senha por um serviço transacional de email externo. O fornecedor e a identidade remetente ainda serão escolhidos.
- Backups do banco devem ficar fora da VM.

## Contas

- Cadastro com nome completo, telefone, endereço, email e data de nascimento.
- Login por email e senha.
- Confirmação de email antes do primeiro checkout e recuperação de senha por email.
- Cadastros públicos começam como Cliente.
- Uma conta inicial de Administrador é provisionada antes de abrir cadastros públicos. Administradores autorizados podem conceder o papel de Administrador a outras contas.
- Uma conta de Administrador também pode comprar.
- A data de nascimento será usada para verificar elegibilidade antes do checkout. O critério depende dos produtos reais e será definido antes de implementar essa validação.

## Catálogo e estoque

- Cada opção que precisa de preço ou estoque próprios é um Produto separado.
- Administradores podem adicionar e editar produtos e preços.
- O preço aplicado e o endereço usado são preservados em cada Pedido.
- Produto arquivado deixa de aceitar novos pedidos, permanece no histórico e mantém o saldo visível para o administrador, mesmo que ainda tenha unidades.
- O estoque é registrado por Produto e Local de estoque.
- Ajustes manuais guardam administrador, data, saldo anterior, saldo novo e motivo. A V1 não registra compras de fornecedores.
- Transferências entre locais são explícitas: subtraem do local de origem e somam no destino, mantendo o total do Produto.
- Para entrega, quantidades em locais diferentes podem se complementar. Para retirada, o estoque precisa estar no local escolhido pelo Cliente.

## Checkout e pedidos

- O checkout exige Cliente autenticado e email confirmado.
- A V1 oferece entrega grátis em Feira de Santana e retirada em um local escolhido pelo Cliente.
- O endereço do perfil é o padrão, mas o Cliente pode informar outro endereço em Feira. O Pedido guarda uma cópia do endereço usado.
- O Pedido é criado como pendente somente depois que o checkout passa pelas validações e o estoque é reservado.
- Um Pedido pendente aguarda confirmação de pagamento, pode ser cancelado pelo Cliente ou Administrador e expira após uma hora se não for confirmado. Cancelamento ou expiração libera a reserva.
- Pedidos pendentes ainda não contam como Vendas.
- O provedor, o método de pagamento e a forma de confirmação do pagamento continuam em aberto.

## Histórico e relatórios

- Clientes consultam os próprios pedidos e seus estados.
- Administradores registram quando um Pedido confirmado foi entregue ou retirado.
- Relatórios contam pedidos confirmados e unidades vendidas.
- “Produto mais vendido” considera o maior número de unidades em pedidos confirmados.
- Vendas são agrupadas pela data de confirmação do pagamento.
- O painel inclui histórico de vendas.

## Pendências explícitas

- Definir o catálogo real e o critério de elegibilidade associado à data de nascimento.
- Escolher provedor e forma de confirmação do pagamento.
- Escolher o serviço transacional de email e a identidade do remetente.
- Confirmar as regras aplicáveis aos produtos reais antes de ativar o checkout comercial.
