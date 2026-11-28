-- Aviso pro Tales quando a costureira mexe na etapa de um pedido —
-- pedido dele, 28/11/2026: ele precisa saber quando ela começa a
-- produzir um pedido de verdade, porque pedido com várias camisas às
-- vezes é produzido aos poucos (ex.: roda 1 de 5), e ele quem lança
-- manualmente a despesa certa em Contas a Pagar. Isso não automatiza
-- o lançamento (continua manual, de propósito), só avisa que algo
-- mudou pra ele ir conferir.
alter table pedidos add column if not exists status_atualizado_costureira_em timestamptz;
