-- Login restrito de Costureira (Fabi/Aline/Cleci) — v101
-- ADITIVO. Mesmo espírito do schema_v27 (Ícaro/produção), adaptado pra
-- Camisaria: aqui existem VÁRIAS costureiras, cada uma só pode ver os
-- PRÓPRIOS pedidos (nunca os das outras), e só depois que o Tales
-- "liberar" aquele pedido — mesmo que ele já tenha atribuído a
-- costureira, ela não enxerga nada até a liberação explícita (pedido
-- do Tales, 28/11/2026: "pode mudar alguma coisa", então ele quer
-- revisar antes de deixar visível pra ela).
--
-- Pensado pra não caracterizar vínculo empregatício (ver CLAUDE.md):
-- nenhuma informação financeira, nenhuma comparação entre costureiras,
-- nenhum dado de remuneração de colega chega nessa tela — só os
-- pedidos liberados pra ELA produzir. A consulta da tela (ver
-- usePedidosCostureira.js) também só busca colunas não-sensíveis,
-- mesma garantia dupla (RLS + SELECT restrito) já usada pro Ícaro.

-- 1) Permite o papel 'costureira' em perfis
alter table perfis drop constraint if exists perfis_papel_check;
alter table perfis add constraint perfis_papel_check check (papel in ('dono', 'vendedor', 'producao', 'costureira'));

-- 2) Trava de liberação — por padrão NINGUÉM vê nada até o Tales liberar
-- pedido por pedido (ou em lote, pela tela). Observação própria da
-- costureira, separada da nota do Tales (mesma ideia de
-- observacoes_producao já usada em pedidos_alfaiataria).
alter table pedidos add column if not exists liberado_producao boolean not null default false;
alter table pedidos add column if not exists observacoes_costureira text;

-- 3) Funções auxiliares
create or replace function is_costureira() returns boolean
  language sql stable
  security definer
  set search_path = public
as $$
  select coalesce((select papel = 'costureira' from perfis where id = auth.uid()), false);
$$;

create or replace function nome_meu_perfil() returns text
  language sql stable
  security definer
  set search_path = public
as $$
  select nome from perfis where id = auth.uid();
$$;

-- 4) RLS — pedidos: só os dela, só liberados
drop policy if exists "costureira_ve_seus_pedidos_liberados" on pedidos;
create policy "costureira_ve_seus_pedidos_liberados" on pedidos
  for select to authenticated using (
    is_costureira() and liberado_producao and costureira = nome_meu_perfil()
  );

-- Update: deixa ela avançar status (produção) e escrever a observação
-- dela. A tela (ShellCostureira) só manda esses campos — "Entregue" fica
-- de fora da lista de opções dela, igual já é pro Ícaro.
drop policy if exists "costureira_atualiza_seus_pedidos_liberados" on pedidos;
create policy "costureira_atualiza_seus_pedidos_liberados" on pedidos
  for update to authenticated using (
    is_costureira() and liberado_producao and costureira = nome_meu_perfil()
  ) with check (
    is_costureira() and costureira = nome_meu_perfil()
  );

-- 5) RLS — tecidos: só os tecidos dos pedidos liberados dela (leitura —
-- as características já vêm prontas do pedido, ela só confere)
drop policy if exists "costureira_ve_tecidos_proprios" on tecidos;
create policy "costureira_ve_tecidos_proprios" on tecidos
  for select to authenticated using (
    is_costureira() and pedido_id in (
      select id from pedidos where costureira = nome_meu_perfil() and liberado_producao
    )
  );

-- ------------------------------------------------------------------
-- Pra cada costureira, SÓ DEPOIS de já ter criado o login dela no
-- Supabase (Authentication > Users > Add user) — rode o insert
-- correspondente, trocando o e-mail. Se rodar antes de criar o login,
-- não acha o e-mail e não faz nada (pode rodar de novo depois).
-- ------------------------------------------------------------------
-- insert into perfis (id, papel, nome)
-- select id, 'costureira', 'Fabiana'
-- from auth.users where email = 'TROCAR@EXEMPLO.COM'
-- on conflict (id) do update set papel = 'costureira', nome = excluded.nome;

-- insert into perfis (id, papel, nome)
-- select id, 'costureira', 'Aline'
-- from auth.users where email = 'TROCAR@EXEMPLO.COM'
-- on conflict (id) do update set papel = 'costureira', nome = excluded.nome;

-- insert into perfis (id, papel, nome)
-- select id, 'costureira', 'Cleci'
-- from auth.users where email = 'TROCAR@EXEMPLO.COM'
-- on conflict (id) do update set papel = 'costureira', nome = excluded.nome;
