-- Doação/uso pessoal sem travar o pedido em "já entregue" na hora de
-- lançar: antes, marcar "🎁 Doação" já colocava o status direto em
-- "Entregue Doação", pulando toda a produção (nunca aparecia em Pedidos
-- Fabi, nunca passava por Em Produção/Prova/Pronto). Esse campo novo
-- guarda a intenção (Doação/Uso Pessoal) separado do status, pra o
-- pedido seguir o fluxo normal de produção e só virar o status terminal
-- (Entregue Doação/Entregue Uso Pessoal) quando o dono realmente marcar
-- a entrega — ver DetalhePedido.jsx (aplicarNovoStatus) e
-- lib/helpers.js (tipoSemVendaDoPedido).
alter table pedidos add column if not exists sem_venda_tipo text;
