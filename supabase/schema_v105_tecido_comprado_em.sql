-- Carimba quando um item de tecido foi marcado como comprado — sem isso
-- não tem como achar "o que eu marquei como comprado hoje" pra desfazer
-- um clique errado (pedido do Tales, 17/12/2026: marcou comprado sem
-- querer e o item sumiu da lista de pendentes).
alter table tecidos add column if not exists comprado_em timestamptz;
