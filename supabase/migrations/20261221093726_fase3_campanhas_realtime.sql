-- ============================================================
-- K.R.I.S. — FASE 3
-- Convites, Escudo do Mestre, ameaças, rolagens e Realtime
-- PostgreSQL / Supabase
--
-- Migração: fase3_campanhas_realtime
-- Incremental: cria somente estruturas ausentes.
-- ============================================================

begin;

-- 1. CONVITES DE CAMPANHA
create table if not exists public.campanha_convites (
  id uuid primary key default gen_random_uuid(),
  campanha_id uuid not null references public.campanhas(id) on delete cascade,
  codigo text not null unique,
  ativo boolean not null default true,
  criado_por uuid not null references auth.users(id) on delete cascade,
  criado_em timestamptz not null default now()
);

create index if not exists campanha_convites_campanha_id_idx
  on public.campanha_convites (campanha_id);

alter table public.campanha_convites enable row level security;
revoke all privileges on table public.campanha_convites from anon, authenticated;
grant select, insert, update, delete on table public.campanha_convites to authenticated;

create policy campanha_convites_mestre_select
on public.campanha_convites for select to authenticated
using (
  exists (
    select 1 from public.campanhas c
    where c.id = campanha_convites.campanha_id
      and c.mestre_id = (select auth.uid())
  )
);

create policy campanha_convites_mestre_insert
on public.campanha_convites for insert to authenticated
with check (
  criado_por = (select auth.uid())
  and exists (
    select 1 from public.campanhas c
    where c.id = campanha_convites.campanha_id
      and c.mestre_id = (select auth.uid())
  )
);

create policy campanha_convites_mestre_update
on public.campanha_convites for update to authenticated
using (
  exists (
    select 1 from public.campanhas c
    where c.id = campanha_convites.campanha_id
      and c.mestre_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1 from public.campanhas c
    where c.id = campanha_convites.campanha_id
      and c.mestre_id = (select auth.uid())
  )
);

create policy campanha_convites_mestre_delete
on public.campanha_convites for delete to authenticated
using (
  exists (
    select 1 from public.campanhas c
    where c.id = campanha_convites.campanha_id
      and c.mestre_id = (select auth.uid())
  )
);

-- 2. ENTRADA EM CAMPANHA POR CÓDIGO
create function public.entrar_campanha_por_codigo(p_codigo text)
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

  insert into public.campanha_membros (campanha_id, usuario_id, papel)
  values (v_campanha_id, v_usuario_id, 'jogador')
  on conflict (campanha_id, usuario_id) do nothing;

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

-- 3. SESSÕES DO ESCUDO DO MESTRE
create table if not exists public.sessoes_escudo (
  id uuid primary key default gen_random_uuid(),
  campanha_id uuid not null references public.campanhas(id) on delete cascade,
  nome text not null,
  ativa boolean not null default true,
  rodada_atual integer not null default 1 check (rodada_atual >= 1),
  turno_atual integer not null default 0 check (turno_atual >= 0),
  iniciativa jsonb not null default '[]'::jsonb,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists sessoes_escudo_campanha_id_idx
  on public.sessoes_escudo (campanha_id);

create trigger sessoes_escudo_atualizado_em
before update on public.sessoes_escudo
for each row execute function public.definir_atualizado_em();

alter table public.sessoes_escudo enable row level security;
revoke all privileges on table public.sessoes_escudo from anon, authenticated;
grant select, insert, update, delete on table public.sessoes_escudo to authenticated;

create policy sessoes_escudo_membros_select
on public.sessoes_escudo for select to authenticated
using (
  public.eh_membro_campanha(campanha_id)
  or exists (
    select 1 from public.campanhas c
    where c.id = sessoes_escudo.campanha_id
      and c.mestre_id = (select auth.uid())
  )
);

create policy sessoes_escudo_mestre_insert
on public.sessoes_escudo for insert to authenticated
with check (
  exists (
    select 1 from public.campanhas c
    where c.id = sessoes_escudo.campanha_id
      and c.mestre_id = (select auth.uid())
  )
);

create policy sessoes_escudo_mestre_update
on public.sessoes_escudo for update to authenticated
using (
  exists (
    select 1 from public.campanhas c
    where c.id = sessoes_escudo.campanha_id
      and c.mestre_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1 from public.campanhas c
    where c.id = sessoes_escudo.campanha_id
      and c.mestre_id = (select auth.uid())
  )
);

create policy sessoes_escudo_mestre_delete
on public.sessoes_escudo for delete to authenticated
using (
  exists (
    select 1 from public.campanhas c
    where c.id = sessoes_escudo.campanha_id
      and c.mestre_id = (select auth.uid())
  )
);

-- 4. AMEAÇAS / NPCs LIVRES
create table if not exists public.ameacas (
  id uuid primary key default gen_random_uuid(),
  campanha_id uuid not null references public.campanhas(id) on delete cascade,
  dono_id uuid not null references auth.users(id) on delete cascade,
  dados jsonb not null,
  visivel_jogadores boolean not null default false,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists ameacas_campanha_id_idx
  on public.ameacas (campanha_id);
create index if not exists ameacas_dono_id_idx
  on public.ameacas (dono_id);
create index if not exists ameacas_visivel_jogadores_idx
  on public.ameacas (visivel_jogadores);

create trigger ameacas_atualizado_em
before update on public.ameacas
for each row execute function public.definir_atualizado_em();

alter table public.ameacas enable row level security;
revoke all privileges on table public.ameacas from anon, authenticated;
grant select, insert, update, delete on table public.ameacas to authenticated;

create policy ameacas_leitura
on public.ameacas for select to authenticated
using (
  exists (
    select 1 from public.campanhas c
    where c.id = ameacas.campanha_id
      and c.mestre_id = (select auth.uid())
  )
  or (
    visivel_jogadores = true
    and public.eh_membro_campanha(campanha_id)
  )
);

create policy ameacas_mestre_insert
on public.ameacas for insert to authenticated
with check (
  exists (
    select 1 from public.campanhas c
    where c.id = ameacas.campanha_id
      and c.mestre_id = (select auth.uid())
  )
);

create policy ameacas_mestre_update
on public.ameacas for update to authenticated
using (
  exists (
    select 1 from public.campanhas c
    where c.id = ameacas.campanha_id
      and c.mestre_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1 from public.campanhas c
    where c.id = ameacas.campanha_id
      and c.mestre_id = (select auth.uid())
  )
);

create policy ameacas_mestre_delete
on public.ameacas for delete to authenticated
using (
  exists (
    select 1 from public.campanhas c
    where c.id = ameacas.campanha_id
      and c.mestre_id = (select auth.uid())
  )
);

-- 5. FEED DE ROLAGENS
create table if not exists public.rolagens_sessao (
  id uuid primary key default gen_random_uuid(),
  campanha_id uuid not null references public.campanhas(id) on delete cascade,
  usuario_id uuid not null references auth.users(id) on delete cascade,
  agente_id uuid references public.agentes(id) on delete set null,
  titulo text not null,
  resultado jsonb not null,
  oculta_mestre boolean not null default false,
  criado_em timestamptz not null default now()
);

create index if not exists rolagens_sessao_campanha_id_idx
  on public.rolagens_sessao (campanha_id);
create index if not exists rolagens_sessao_usuario_id_idx
  on public.rolagens_sessao (usuario_id);
create index if not exists rolagens_sessao_agente_id_idx
  on public.rolagens_sessao (agente_id);
create index if not exists rolagens_sessao_campanha_criado_em_idx
  on public.rolagens_sessao (campanha_id, criado_em desc);

alter table public.rolagens_sessao enable row level security;
revoke all privileges on table public.rolagens_sessao from anon, authenticated;
grant select, insert, delete on table public.rolagens_sessao to authenticated;

create policy rolagens_sessao_membros_insert
on public.rolagens_sessao for insert to authenticated
with check (
  (select auth.uid()) = usuario_id
  and public.eh_membro_campanha(campanha_id)
  and (
    agente_id is null
    or exists (
      select 1 from public.agentes a
      where a.id = rolagens_sessao.agente_id
        and a.dono_id = (select auth.uid())
    )
    or exists (
      select 1 from public.campanhas c
      where c.id = rolagens_sessao.campanha_id
        and c.mestre_id = (select auth.uid())
    )
  )
);

create policy rolagens_sessao_membros_select
on public.rolagens_sessao for select to authenticated
using (
  public.eh_membro_campanha(campanha_id)
  and (
    oculta_mestre = false
    or usuario_id = (select auth.uid())
    or exists (
      select 1 from public.campanhas c
      where c.id = rolagens_sessao.campanha_id
        and c.mestre_id = (select auth.uid())
    )
  )
);

create policy rolagens_sessao_mestre_delete
on public.rolagens_sessao for delete to authenticated
using (
  exists (
    select 1 from public.campanhas c
    where c.id = rolagens_sessao.campanha_id
      and c.mestre_id = (select auth.uid())
  )
);

-- 6. POLÍTICAS DE AUTORIZAÇÃO DO REALTIME PRIVADO
create policy campanha_realtime_receber
on realtime.messages for select to authenticated
using (
  extension in ('broadcast', 'presence')
  and case
    when realtime.topic() ~
      '^campanha:[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    then public.eh_membro_campanha(
      split_part(realtime.topic(), ':', 2)::uuid
    )
    else false
  end
);

create policy campanha_realtime_enviar
on realtime.messages for insert to authenticated
with check (
  extension in ('broadcast', 'presence')
  and case
    when realtime.topic() ~
      '^campanha:[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    then public.eh_membro_campanha(
      split_part(realtime.topic(), ':', 2)::uuid
    )
    else false
  end
);

-- 7. PUBLICAÇÃO supabase_realtime (idempotente)
do $$
begin
  if not exists (
    select 1 from pg_publication where pubname = 'supabase_realtime'
  ) then
    raise exception 'A publicação supabase_realtime não existe.';
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'sessoes_escudo'
  ) then
    execute 'alter publication supabase_realtime add table public.sessoes_escudo';
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'rolagens_sessao'
  ) then
    execute 'alter publication supabase_realtime add table public.rolagens_sessao';
  end if;
end;
$$;

commit;
