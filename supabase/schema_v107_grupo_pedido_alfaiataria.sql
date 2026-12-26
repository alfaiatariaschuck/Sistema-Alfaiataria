-- Agrupa peças lançadas juntas (Quantidade 2+ no Pedido Alfaiataria) sob
-- um mesmo pedido, pra aparecerem juntas no Controle de Produção — cada
-- uma mantendo sua própria evolução de produção/entrega, só a exibição
-- fica agrupada (pedido do Tales, 26/12/2026: "Felipe Brack 2 Blazer" e
-- "Mariano 2 Calça" apareciam soltos, sem ligação visual entre as peças
-- do mesmo pedido). Nulo = peça avulsa (comportamento de sempre).
alter table pedidos_alfaiataria add column if not exists grupo_pedido_id uuid;
