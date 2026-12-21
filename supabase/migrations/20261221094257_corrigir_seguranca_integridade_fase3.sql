-- ============================================================
-- K.R.I.S. — CORREÇÕES DA FASE 3
-- Segurança, integridade e índices
-- PostgreSQL / Supabase
--
-- Migração corretiva incremental.
-- ============================================================

begin;

-- 1. CONVITES: validar código e indexar criado_por

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.campanha_convites'::regclass
      and conname = 'campanha_convites_codigo_formato_check'
  ) then
    alter table public.campanha_convites
      add constraint campanha_convites_codigo_formato_check
      check (
        codigo = btrim(codigo)
        and char_length(codigo) >= 12
      );
  end if;
end;
$$;

create index if not exists campanha_convites_criado_por_idx
  on public.campanha_convites (criado_por);


-- 2. ENTRADA POR CÓDIGO:
-- Não inserir o mestre como jogador na própria campanha.

create or replace function public.entrar_campanha_por_codigo(p_codigo text)
returns table (campanha_id uuid, nome text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_usuario_id uuid;
  v_campanha_id uuid;
begin
  v_usuario_id := (select auth.uid());

  if v_usuario_id is null then
    raise exception 'É necessário estar autenticado para entrar em uma campanha.';
  end if;

  if p_codigo is null or btrim(p_codigo) = '' then
    raise exception 'Código de convite inválido ou revogado.';
  end if;

  select cc.campanha_id
    into v_campanha_id
  from public.campanha_convites cc
  where cc.codigo = btrim(p_codigo)
    and cc.ativo = true
  limit 1;

  if v_campanha_id is null then
    raise exception 'Código de convite inválido ou revogado.';
  end if;

  if not exists (
    select 1
    from public.campanhas c
    where c.id = v_campanha_id
      and c.mestre_id = v_usuario_id
  ) then
    insert into public.campanha_membros
      (campanha_id, usuario_id, papel)
    values
      (v_campanha_id, v_usuario_id, 'jogador')
    on conflict (campanha_id, usuario_id) do nothing;
  end if;

  return query
  select c.id, c.nome
  from public.campanhas c
  where c.id = v_campanha_id;
end;
$$;

revoke all on function public.entrar_campanha_por_codigo(text)
  from public, anon, authenticated;

grant execute on function public.entrar_campanha_por_codigo(text)
  to authenticated;


-- 3. SESSÕES DO ESCUDO:
-- iniciativa deve ser sempre um array JSON.

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.sessoes_escudo'::regclass
      and conname = 'sessoes_escudo_iniciativa_array_check'
  ) then
    alter table public.sessoes_escudo
      add constraint sessoes_escudo_iniciativa_array_check
      check (jsonb_typeof(iniciativa) = 'array');
  end if;
end;
$$;


-- 4. AMEAÇAS:
-- O dono informado deve ser o usuário autenticado.

drop policy if exists ameacas_mestre_insert
  on public.ameacas;

create policy ameacas_mestre_insert
on public.ameacas
for insert
to authenticated
with check (
  dono_id = (select auth.uid())
  and exists (
    select 1
    from public.campanhas c
    where c.id = ameacas.campanha_id
      and c.mestre_id = (select auth.uid())
  )
);

drop policy if exists ameacas_mestre_update
  on public.ameacas;

create policy ameacas_mestre_update
on public.ameacas
for update
to authenticated
using (
  exists (
    select 1
    from public.campanhas c
    where c.id = ameacas.campanha_id
      and c.mestre_id = (select auth.uid())
  )
)
with check (
  dono_id = (select auth.uid())
  and exists (
    select 1
    from public.campanhas c
    where c.id = ameacas.campanha_id
      and c.mestre_id = (select auth.uid())
  )
);


-- 5. ROLAGENS:
-- Para o mestre usar ficha de outro jogador,
-- ela também precisa estar atribuída à campanha.

drop policy if exists rolagens_sessao_membros_insert
  on public.rolagens_sessao;

create policy rolagens_sessao_membros_insert
on public.rolagens_sessao
for insert
to authenticated
with check (
  (select auth.uid()) = usuario_id
  and public.eh_membro_campanha(campanha_id)
  and (
    agente_id is null

    or exists (
      select 1
      from public.agentes a
      where a.id = rolagens_sessao.agente_id
        and a.dono_id = (select auth.uid())
    )

    or exists (
      select 1
      from public.campanhas c
      where c.id = rolagens_sessao.campanha_id
        and c.mestre_id = (select auth.uid())
        and exists (
          select 1
          from public.campanha_atribuicoes ca
          where ca.campanha_id = rolagens_sessao.campanha_id
            and ca.agente_id = rolagens_sessao.agente_id
        )
    )
  )
);


-- 6. ÍNDICE REDUNDANTE:
-- O índice composto já atende consultas por campanha_id.

drop index if exists public.rolagens_sessao_campanha_id_idx;


commit;
