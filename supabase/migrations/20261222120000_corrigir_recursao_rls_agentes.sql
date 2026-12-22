-- ============================================================
-- K.R.I.S — corrigir recursão de RLS em public.agentes
-- Migração: 20261222120000_corrigir_recursao_rls_agentes
-- PostgreSQL 17 / Supabase — incremental e idempotente
--
-- PROBLEMA CORRIGIDO
--   O banco aplicado tinha, em public.campanha_atribuicoes, a policy
--   campanha_atribuicoes_proprietario_leitura (SELECT) que lia
--   public.agentes; e public.agentes tinha agentes_membros_leitura
--   (SELECT) que lia public.campanha_atribuicoes. O encadeamento
--   agentes -> campanha_atribuicoes -> agentes reentrava em agentes no
--   mesmo comando e o Postgres abortava com:
--     ERROR: 42P17: infinite recursion detected in policy for relation "agentes"
--   Disparava em qualquer leitura de agentes, inclusive no upsert feito
--   por src/lib/supabase/sincronizacao.ts (INSERT ... ON CONFLICT DO
--   UPDATE), porque o app envia a ficha com "Prefer: return=..." e a
--   árvore de consulta avalia INSERT + UPDATE + SELECT de agentes.
--
-- COMO FOI RESOLVIDO
--   Funções auxiliares SECURITY DEFINER, STABLE, com
--   `set search_path = public` e EXECUTE restrito a authenticated.
--   Elas resolvem as regras sem reentrar em RLS, então nenhuma policy
--   precisa ler a outra tabela do ciclo.
--
-- REGRAS DE PRIVACIDADE PRESERVADAS (sem alteração de semântica)
--   - dono_id continua o único que insere, atualiza e exclui em agentes
--     (agentes_dono_gerencia intacta);
--   - membro da campanha continua apenas com SELECT em agentes, via
--     vínculo em campanha_atribuicoes;
--   - dono do agente continua vendo a própria atribuição;
--   - mestre da campanha continua podendo atribuir/desatribuir agentes
--     e registrar rolagens.
--
-- NÃO faz DROP TABLE, TRUNCATE ou DELETE de dados;
-- não altera realtime.messages nem as policies do Realtime.
--
-- Projeto de fã não oficial, gratuito e sem monetização;
-- contém material gerado/assistido por inteligência artificial.
-- ============================================================

begin;

-- 1. Membresia: reafirmada com SECURITY DEFINER + search_path fixo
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

-- 2. Mestria da campanha
create or replace function public.eh_mestre_campanha(p_campanha_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.campanhas c
    where c.id = p_campanha_id
      and c.mestre_id = (select auth.uid())
  );
$$;

-- 3. Dono do agente (quebra o sentido campanha_atribuicoes -> agentes)
create or replace function public.eh_dono_agente(p_agente_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.agentes a
    where a.id = p_agente_id
      and a.dono_id = (select auth.uid())
  );
$$;

-- 4. Agente atribuído a uma campanha específica
create or replace function public.agente_atribuido_a_campanha(
  p_agente_id uuid,
  p_campanha_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.campanha_atribuicoes ca
    where ca.agente_id = p_agente_id
      and ca.campanha_id = p_campanha_id
  );
$$;

-- 5. Leitura de agente por vínculo em campanha
--    (quebra o sentido agentes -> campanha_atribuicoes)
create or replace function public.usuario_pode_ler_agente_em_campanha(p_agente_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.campanha_atribuicoes ca
    where ca.agente_id = p_agente_id
      and public.eh_membro_campanha(ca.campanha_id)
  );
$$;

-- 6. Permissões: ninguém além de authenticated executa
revoke all on function public.eh_membro_campanha(uuid) from public, anon, authenticated;
revoke all on function public.eh_mestre_campanha(uuid) from public, anon, authenticated;
revoke all on function public.eh_dono_agente(uuid) from public, anon, authenticated;
revoke all on function public.agente_atribuido_a_campanha(uuid, uuid) from public, anon, authenticated;
revoke all on function public.usuario_pode_ler_agente_em_campanha(uuid) from public, anon, authenticated;

grant execute on function public.eh_membro_campanha(uuid) to authenticated;
grant execute on function public.eh_mestre_campanha(uuid) to authenticated;
grant execute on function public.eh_dono_agente(uuid) to authenticated;
grant execute on function public.agente_atribuido_a_campanha(uuid, uuid) to authenticated;
grant execute on function public.usuario_pode_ler_agente_em_campanha(uuid) to authenticated;

-- 7. agentes: leitura por vínculo passa a usar função SECURITY DEFINER
--    (agentes_dono_gerencia permanece intacta)
drop policy if exists agentes_membros_leitura on public.agentes;
create policy agentes_membros_leitura
on public.agentes for select to authenticated
using (public.usuario_pode_ler_agente_em_campanha(agentes.id));

-- 8. campanha_atribuicoes: nenhuma policy lê agentes diretamente
drop policy if exists campanha_atribuicoes_proprietario_leitura on public.campanha_atribuicoes;
create policy campanha_atribuicoes_proprietario_leitura
on public.campanha_atribuicoes for select to authenticated
using (public.eh_dono_agente(agente_id));

drop policy if exists campanha_atribuicoes_autorizados_inserem on public.campanha_atribuicoes;
create policy campanha_atribuicoes_autorizados_inserem
on public.campanha_atribuicoes for insert to authenticated
with check (
  public.eh_dono_agente(agente_id)
  or public.eh_mestre_campanha(campanha_id)
);

drop policy if exists campanha_atribuicoes_autorizados_atualizam on public.campanha_atribuicoes;
create policy campanha_atribuicoes_autorizados_atualizam
on public.campanha_atribuicoes for update to authenticated
using (
  public.eh_dono_agente(agente_id)
  or public.eh_mestre_campanha(campanha_id)
)
with check (
  public.eh_dono_agente(agente_id)
  or public.eh_mestre_campanha(campanha_id)
);

drop policy if exists campanha_atribuicoes_autorizados_excluem on public.campanha_atribuicoes;
create policy campanha_atribuicoes_autorizados_excluem
on public.campanha_atribuicoes for delete to authenticated
using (
  public.eh_dono_agente(agente_id)
  or public.eh_mestre_campanha(campanha_id)
);

-- 9. rolagens_sessao: mesma troca, preservando a regra do mestre
drop policy if exists rolagens_sessao_membros_insert on public.rolagens_sessao;
create policy rolagens_sessao_membros_insert
on public.rolagens_sessao for insert to authenticated
with check (
  (select auth.uid()) = usuario_id
  and public.eh_membro_campanha(campanha_id)
  and (
    agente_id is null
    or public.eh_dono_agente(agente_id)
    or (
      public.eh_mestre_campanha(campanha_id)
      and public.agente_atribuido_a_campanha(agente_id, campanha_id)
    )
  )
);

-- 10. Verificação: nenhuma policy de SELECT/ALL deve ler agentes direto
do $$
declare
  v_restantes text;
begin
  select string_agg(p.tablename || '.' || p.policyname, ', ' order by p.tablename, p.policyname)
    into v_restantes
  from pg_policies p
  where p.schemaname = 'public'
    and p.tablename <> 'agentes'
    and p.cmd in ('SELECT', 'ALL')
    and (
      coalesce(p.qual, '') ilike '%from agentes%'
      or coalesce(p.with_check, '') ilike '%from agentes%'
    );

  if v_restantes is null then
    raise notice 'OK: nenhuma policy de SELECT/ALL lê public.agentes diretamente.';
  else
    raise notice 'ATENÇÃO: ainda leem public.agentes: %', v_restantes;
  end if;
end;
$$;

commit;
