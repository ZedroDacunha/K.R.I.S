create table if not exists public.perfis (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
alter table public.perfis enable row level security;
grant select, insert, update on table public.perfis to authenticated;
drop policy if exists "Cada pessoa pode consultar o próprio perfil" on public.perfis;
create policy "Cada pessoa pode consultar o próprio perfil" on public.perfis for select to authenticated using ((select auth.uid()) = id);
drop policy if exists "Cada pessoa pode criar o próprio perfil" on public.perfis;
create policy "Cada pessoa pode criar o próprio perfil" on public.perfis for insert to authenticated with check ((select auth.uid()) = id);
drop policy if exists "Cada pessoa pode atualizar o próprio perfil" on public.perfis;
create policy "Cada pessoa pode atualizar o próprio perfil" on public.perfis for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create or replace function public.criar_perfil_apos_cadastro()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.perfis (id, nome)
  values (new.id, nullif(trim(new.raw_user_meta_data ->> 'nome'), ''))
  on conflict (id) do nothing;
  return new;
end;
$$;
revoke all on function public.criar_perfil_apos_cadastro() from public;
drop trigger if exists ao_criar_usuario_criar_perfil on auth.users;
create trigger ao_criar_usuario_criar_perfil after insert on auth.users
for each row execute function public.criar_perfil_apos_cadastro();
