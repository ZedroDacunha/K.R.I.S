-- ============================================================
-- K.R.I.S. — FASE 2
-- Migração: 0001_inicial
-- Domínio: português do Brasil (PT-BR)
-- PostgreSQL 17 / Supabase
-- ============================================================

begin;

-- 1. PERFIS — evolução compatível da tabela existente
alter table public.perfis
  add column if not exists nome_exibicao text;

update public.perfis
set nome_exibicao = nome
where nome_exibicao is null
  and nome is not null;

create or replace function public.atualizar_perfil_atualizado_em()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    if new.nome_exibicao is distinct from old.nome_exibicao then
      new.nome := new.nome_exibicao;
    elsif new.nome is distinct from old.nome then
      new.nome_exibicao := new.nome;
    end if;
  else
    new.nome_exibicao := coalesce(new.nome_exibicao, new.nome);
    new.nome := coalesce(new.nome, new.nome_exibicao);
  end if;

  new.atualizado_em := now();
  return new;
end;
$$;

create trigger perfis_atualizar_em
before insert or update on public.perfis
for each row
execute function public.atualizar_perfil_atualizado_em();

create or replace function public.criar_perfil_apos_cadastro()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_nome text;
begin
  v_nome := nullif(trim(new.raw_user_meta_data ->> 'nome'), '');

  insert into public.perfis (id, nome, nome_exibicao)
  values (new.id, v_nome, v_nome)
  on conflict (id) do nothing;

  return new;
end;
$$;

-- O gatilho existente em auth.users permanece associado
-- à função: ao_criar_usuario_criar_perfil.

-- 2. AGENTES
create table public.agentes (
  id uuid primary key default gen_random_uuid(),
  dono_id uuid not null references auth.users(id) on delete cascade,
  dados jsonb not null,
  versao_schema text not null default '1.0.0',
  edicao_id text not null default 'op-1e',
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index agentes_dono_id_idx on public.agentes(dono_id);

-- 3. CAMPANHAS
create table public.campanhas (
  id uuid primary key default gen_random_uuid(),
  mestre_id uuid not null references auth.users(id) on delete cascade,
  nome text not null,
  criado_em timestamptz not null default now()
);

create index campanhas_mestre_id_idx on public.campanhas(mestre_id);

-- 4. CAMPANHA_MEMBROS
create table public.campanha_membros (
  campanha_id uuid not null references public.campanhas(id) on delete cascade,
  usuario_id uuid not null references auth.users(id) on delete cascade,
  papel text not null default 'jogador'
    check (papel in ('mestre', 'jogador')),
  primary key (campanha_id, usuario_id)
);

create index campanha_membros_usuario_id_idx
  on public.campanha_membros(usuario_id);

-- 5. CAMPANHA_ATRIBUICOES
create table public.campanha_atribuicoes (
  campanha_id uuid not null references public.campanhas(id) on delete cascade,
  agente_id uuid not null references public.agentes(id) on delete cascade,
  primary key (campanha_id, agente_id)
);

create index campanha_atribuicoes_agente_id_idx
  on public.campanha_atribuicoes(agente_id);

-- 6. COMPARTILHAMENTOS
create table public.compartilhamentos (
  id uuid primary key default gen_random_uuid(),
  agente_id uuid not null references public.agentes(id) on delete cascade,
  dono_id uuid not null references auth.users(id) on delete cascade,
  token text not null unique,
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);

create index compartilhamentos_agente_id_idx
  on public.compartilhamentos(agente_id);

create index compartilhamentos_dono_id_idx
  on public.compartilhamentos(dono_id);

-- 7. HOMEBREW_PACOTES
create table public.homebrew_pacotes (
  id uuid primary key default gen_random_uuid(),
  dono_id uuid not null references auth.users(id) on delete cascade,
  dados jsonb not null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index homebrew_pacotes_dono_id_idx
  on public.homebrew_pacotes(dono_id);

-- 8. GATILHOS DE ATUALIZAÇÃO
create or replace function public.definir_atualizado_em()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.atualizado_em := now();
  return new;
end;
$$;

create trigger agentes_atualizar_em
before update on public.agentes
for each row
execute function public.definir_atualizado_em();

create trigger homebrew_pacotes_atualizar_em
before update on public.homebrew_pacotes
for each row
execute function public.definir_atualizado_em();

-- 9. FUNÇÃO AUXILIAR DE MEMBRESIA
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

revoke execute on function public.eh_membro_campanha(uuid)
  from public, anon;
grant execute on function public.eh_membro_campanha(uuid)
  to authenticated;

-- 10. RLS
alter table public.perfis enable row level security;
alter table public.agentes enable row level security;
alter table public.campanhas enable row level security;
alter table public.campanha_membros enable row level security;
alter table public.campanha_atribuicoes enable row level security;
alter table public.compartilhamentos enable row level security;
alter table public.homebrew_pacotes enable row level security;

-- 11. AGENTES
create policy agentes_dono_gerencia
on public.agentes
for all to authenticated
using ((select auth.uid()) = dono_id)
with check ((select auth.uid()) = dono_id);

create policy agentes_membros_leitura
on public.agentes
for select to authenticated
using (
  exists (
    select 1
    from public.campanha_atribuicoes ca
    where ca.agente_id = agentes.id
      and public.eh_membro_campanha(ca.campanha_id)
  )
);

-- 12. CAMPANHAS
create policy campanhas_membros_leitura
on public.campanhas
for select to authenticated
using (public.eh_membro_campanha(id));

create policy campanhas_mestre_cria
on public.campanhas
for insert to authenticated
with check (mestre_id = (select auth.uid()));

create policy campanhas_mestre_atualiza
on public.campanhas
for update to authenticated
using (mestre_id = (select auth.uid()))
with check (mestre_id = (select auth.uid()));

create policy campanhas_mestre_exclui
on public.campanhas
for delete to authenticated
using (mestre_id = (select auth.uid()));

-- 13. CAMPANHA_MEMBROS
create policy campanha_membros_leitura
on public.campanha_membros
for select to authenticated
using (public.eh_membro_campanha(campanha_id));

create policy campanha_membros_mestre_insere
on public.campanha_membros
for insert to authenticated
with check (
  exists (
    select 1 from public.campanhas c
    where c.id = campanha_id
      and c.mestre_id = (select auth.uid())
  )
);

create policy campanha_membros_mestre_atualiza
on public.campanha_membros
for update to authenticated
using (
  exists (
    select 1 from public.campanhas c
    where c.id = campanha_id
      and c.mestre_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1 from public.campanhas c
    where c.id = campanha_id
      and c.mestre_id = (select auth.uid())
  )
);

create policy campanha_membros_mestre_exclui
on public.campanha_membros
for delete to authenticated
using (
  exists (
    select 1 from public.campanhas c
    where c.id = campanha_id
      and c.mestre_id = (select auth.uid())
  )
);

-- 14. CAMPANHA_ATRIBUICOES
create policy campanha_atribuicoes_membros_leitura
on public.campanha_atribuicoes
for select to authenticated
using (public.eh_membro_campanha(campanha_id));

create policy campanha_atribuicoes_autorizados_inserem
on public.campanha_atribuicoes
for insert to authenticated
with check (
  exists (
    select 1 from public.agentes a
    where a.id = agente_id
      and a.dono_id = (select auth.uid())
  )
  or
  exists (
    select 1 from public.campanhas c
    where c.id = campanha_id
      and c.mestre_id = (select auth.uid())
  )
);

create policy campanha_atribuicoes_autorizados_atualizam
on public.campanha_atribuicoes
for update to authenticated
using (
  exists (
    select 1 from public.agentes a
    where a.id = agente_id
      and a.dono_id = (select auth.uid())
  )
  or
  exists (
    select 1 from public.campanhas c
    where c.id = campanha_id
      and c.mestre_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1 from public.agentes a
    where a.id = agente_id
      and a.dono_id = (select auth.uid())
  )
  or
  exists (
    select 1 from public.campanhas c
    where c.id = campanha_id
      and c.mestre_id = (select auth.uid())
  )
);

create policy campanha_atribuicoes_autorizados_excluem
on public.campanha_atribuicoes
for delete to authenticated
using (
  exists (
    select 1 from public.agentes a
    where a.id = agente_id
      and a.dono_id = (select auth.uid())
  )
  or
  exists (
    select 1 from public.campanhas c
    where c.id = campanha_id
      and c.mestre_id = (select auth.uid())
  )
);

-- 15. COMPARTILHAMENTOS
create policy compartilhamentos_dono_gerencia
on public.compartilhamentos
for all to authenticated
using ((select auth.uid()) = dono_id)
with check ((select auth.uid()) = dono_id);

-- 16. HOMEBREW_PACOTES
create policy homebrew_pacotes_dono_gerencia
on public.homebrew_pacotes
for all to authenticated
using ((select auth.uid()) = dono_id)
with check ((select auth.uid()) = dono_id);

-- 17. GRANTS DA DATA API
revoke all on table
  public.perfis,
  public.agentes,
  public.campanhas,
  public.campanha_membros,
  public.campanha_atribuicoes,
  public.compartilhamentos,
  public.homebrew_pacotes
from anon;

revoke all on table public.perfis from authenticated;
grant select, update on table public.perfis to authenticated;

grant select, insert, update, delete on table
  public.agentes,
  public.campanhas,
  public.campanha_membros,
  public.campanha_atribuicoes,
  public.compartilhamentos,
  public.homebrew_pacotes
to authenticated;

-- 18. RPC PÚBLICA SOMENTE-LEITURA
create or replace function public.obter_ficha_por_token(p_token text)
returns table (
  id uuid,
  dados jsonb,
  versao_schema text,
  edicao_id text,
  atualizado_em timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    a.id,
    a.dados,
    a.versao_schema,
    a.edicao_id,
    a.atualizado_em
  from public.compartilhamentos c
  join public.agentes a on a.id = c.agente_id
  where p_token is not null
    and length(p_token) >= 16
    and c.token = p_token
    and c.ativo = true;
$$;

revoke all on function public.obter_ficha_por_token(text)
  from public;
grant execute on function public.obter_ficha_por_token(text)
  to anon, authenticated;

-- 19. STORAGE: AVATARES
insert into storage.buckets (
  id, name, public, file_size_limit, allowed_mime_types
)
values (
  'avatares',
  'avatares',
  true,
  524288,
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do nothing;

create policy avatares_leitura_publica
on storage.objects
for select to public
using (bucket_id = 'avatares');

create policy avatares_usuario_insere
on storage.objects
for insert to authenticated
with check (
  bucket_id = 'avatares'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
  and owner_id = (select auth.uid()::text)
);

create policy avatares_usuario_atualiza
on storage.objects
for update to authenticated
using (
  bucket_id = 'avatares'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
  and owner_id = (select auth.uid()::text)
)
with check (
  bucket_id = 'avatares'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
  and owner_id = (select auth.uid()::text)
);

create policy avatares_usuario_exclui
on storage.objects
for delete to authenticated
using (
  bucket_id = 'avatares'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
  and owner_id = (select auth.uid()::text)
);

commit;
