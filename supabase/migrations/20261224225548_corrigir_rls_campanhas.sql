-- 20261224225548_corrigir_rls_campanhas.sql
--
-- Corrige: `new row violates row-level security policy for table "campanhas"`
-- ao criar uma campanha em /campanhas.
--
-- Causa: a policy de SELECT de public.campanhas era apenas
--   using (public.eh_membro_campanha(id))
-- A função é STABLE e roda em SECURITY DEFINER, portanto usa o snapshot da
-- instrução. O app cria a campanha com `.insert(...).select(...).single()`,
-- ou seja, `INSERT ... RETURNING`; a linha recém-inserida ainda não existe
-- nesse snapshot, `eh_membro_campanha(id)` retorna falso e o PostgREST
-- devolve a violação de RLS mesmo com o WITH CHECK do INSERT satisfeito.
--
-- Correção: a policy de SELECT passa a aceitar a própria linha comparando
-- mestre_id direto com auth.uid() (avaliado sobre a tupla devolvida, sem
-- consultar a tabela), mantendo a função para o caso de membros.
--
-- Sem DROP TABLE, sem TRUNCATE, sem DELETE de dados, RLS permanece ativa.
-- Todas as policies seguem `to authenticated`, com auth.uid() em `(select ...)`.

begin;

-- 1) SELECT de public.campanhas ------------------------------------------------
drop policy if exists campanhas_membros_leitura on public.campanhas;
drop policy if exists campanhas_leitura on public.campanhas;

create policy campanhas_leitura
  on public.campanhas
  for select
  to authenticated
  using (
    mestre_id = (select auth.uid())
    or public.eh_membro_campanha(id)
  );

-- 2) INSERT / UPDATE / DELETE (reafirmados, mesmo comportamento anterior) ------
drop policy if exists campanhas_mestre_cria on public.campanhas;
create policy campanhas_mestre_cria
  on public.campanhas
  for insert
  to authenticated
  with check (mestre_id = (select auth.uid()));

drop policy if exists campanhas_mestre_atualiza on public.campanhas;
create policy campanhas_mestre_atualiza
  on public.campanhas
  for update
  to authenticated
  using (mestre_id = (select auth.uid()))
  with check (mestre_id = (select auth.uid()));

drop policy if exists campanhas_mestre_exclui on public.campanhas;
create policy campanhas_mestre_exclui
  on public.campanhas
  for delete
  to authenticated
  using (mestre_id = (select auth.uid()));

-- 3) Privilégios ---------------------------------------------------------------
revoke all on table public.campanhas from anon;
grant select, insert, update, delete on table public.campanhas to authenticated;

-- 4) Função auxiliar: reafirma a definição segura (lógica idêntica) ------------
create or replace function public.eh_membro_campanha(p_campanha_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    exists (
      select 1
      from public.campanhas c
      where c.id = p_campanha_id
        and c.mestre_id = (select auth.uid())
    )
    or
    exists (
      select 1
      from public.campanha_membros cm
      where cm.campanha_id = p_campanha_id
        and cm.usuario_id = (select auth.uid())
    );
$$;

revoke all on function public.eh_membro_campanha(uuid) from public;
revoke all on function public.eh_membro_campanha(uuid) from anon;
grant execute on function public.eh_membro_campanha(uuid) to authenticated;

commit;
