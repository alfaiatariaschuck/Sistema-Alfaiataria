-- Desfaz o schema_v107: o Tales decidiu voltar a lançar cada peça
-- vendida individualmente (sem Quantidade/agrupamento no Controle de
-- Produção), então essa coluna fica sem uso (pedido do Tales,
-- 26/12/2026: "volta tudo como estava e eu irei lancar individualmente
-- cada peca vendida").
alter table pedidos_alfaiataria drop column if exists grupo_pedido_id;
