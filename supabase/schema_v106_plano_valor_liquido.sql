-- Valor líquido recebido na venda do plano de assinatura (desconta a
-- taxa de cartão, igual já existe pra pedido de camisa/peça de
-- alfaiataria) — faltava esse campo e o de forma de pagamento na tela,
-- então não dava pra corrigir um valor lançado sem a taxa de cartão
-- descontada (pedido do Tales, 26/12/2026).
alter table planos_assinatura add column if not exists valor_liquido_recebido numeric;
