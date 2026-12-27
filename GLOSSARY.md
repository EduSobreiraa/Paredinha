# Paredinha Store

Vocabulário do catálogo e das compras feitas dentro do app. Os itens exibidos hoje são placeholders; o catálogo real ainda será definido.

## Contas

**Cliente**:
Pessoa que cria uma conta para comprar no app. O checkout exige autenticação e email confirmado; cada pedido guarda o endereço usado, que pode ser diferente do endereço do perfil.

**Elegibilidade de compra**:
Permissão para concluir o checkout verificada a partir da data de nascimento. O critério aplicável será definido quando o catálogo real for conhecido.

**Administrador**:
Conta autorizada a gerenciar produtos, preços, estoque e vendas. Cadastros públicos começam como **Cliente**; uma conta inicial é provisionada antes deles e contas autorizadas podem conceder o papel de administrador. Uma conta de administrador também pode comprar.

**Email da conta**:
Endereço usado para entrar no app, confirmar a conta e receber instruções para redefinir a senha.

## Catálogo e estoque

**Produto**:
Item vendável com preço unitário próprio. Cada opção que precisa de preço ou estoque separados é um produto distinto. Um produto arquivado deixa de aceitar novos pedidos, permanece no histórico e mantém seu saldo visível no painel.

**Local de estoque**:
Lugar onde a quantidade disponível de um **Produto** é registrada.

**Ajuste de estoque**:
Alteração manual da quantidade de um **Produto** em um **Local de estoque**. O registro guarda administrador, data, saldo anterior, saldo novo e motivo; não registra uma compra de fornecedor.

**Transferência de estoque**:
Movimentação explícita de uma quantidade de um **Local de estoque** para outro; reduz o saldo de origem e aumenta o saldo de destino, sem alterar o total do **Produto**.

**Reserva de estoque**:
Quantidade separada para um **Pedido pendente**. Em entrega, quantidades de vários locais podem se complementar; para retirada, a reserva depende do local escolhido.

## Compras

**Checkout**:
Fluxo dentro do app em que um **Cliente** autenticado conclui a sacola e cria um **Pedido**. O meio de pagamento e a forma de confirmação ainda não foram definidos.

**Pedido**:
Compra criada no checkout. O preço de cada produto e o endereço usado ficam registrados como estavam no momento da criação.

**Pedido pendente**:
Pedido cujo checkout foi validado e cujo estoque foi reservado, mas ainda sem pagamento confirmado. Cliente e administrador podem cancelá-lo; se não for confirmado, expira uma hora após a criação e libera a reserva.

**Venda**:
Um **Pedido** cujo pagamento foi confirmado. Relatórios contam pedidos confirmados e unidades vendidas; a data da venda é a data da confirmação do pagamento.

**Unidades vendidas**:
Soma das quantidades de produtos em **Pedidos** com pagamento confirmado. O produto mais vendido é o que tem a maior quantidade de unidades vendidas.

**Histórico de pedidos**:
Lista dos pedidos do próprio **Cliente** e seus estados; o **Administrador** registra quando cada pedido foi entregue ou retirado.

**Entrega V1**:
O app oferece entrega grátis em Feira de Santana e retirada. Para entrega, quantidades de vários locais podem se complementar; para retirada, o estoque deve estar disponível no local escolhido. Após a confirmação do pagamento, o **Administrador** registra se o pedido foi entregue ou retirado.
