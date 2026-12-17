-- Selo "urgente" por pedido, só pro controle visual do dono na lista de
-- Pedidos (Fabi/Aline/Cleci/Deivid) — marca a linha inteira em vermelho
-- pra sinalizar que esse pedido precisa passar na frente dos outros.
alter table pedidos add column if not exists urgente boolean not null default false;
