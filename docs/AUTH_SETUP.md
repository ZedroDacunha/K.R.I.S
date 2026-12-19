# Supabase Auth — configuração do K.R.I.S

A autenticação usa Supabase Auth com sessões em cookies via `@supabase/ssr`.
As rotas da aplicação são privadas por padrão. Somente `/login`, `/cadastro`,
`/recuperar-senha` e `/auth/callback` ficam públicas. A tela `/redefinir-senha`
exige uma sessão válida criada pelo link de recuperação.

## Variáveis de ambiente

Copie `.env.example` para `.env.local` e preencha:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://mpbsyuhhxzpyjbyjxgld.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

A chave publishable é própria para o cliente. Nunca coloque uma chave `secret`
ou `service_role` em variáveis `NEXT_PUBLIC_*`, no navegador ou no Git.

No ambiente de produção, configure as mesmas variáveis no provedor de hospedagem,
substituindo `NEXT_PUBLIC_APP_URL` pela URL pública real.

## URLs de redirecionamento no Supabase

No painel do Supabase, abra **Authentication → URL Configuration** e configure:

- Site URL: `http://localhost:3000` durante o desenvolvimento.
- Redirect URLs: `http://localhost:3000/auth/callback` e a URL de produção terminando em `/auth/callback`.

Se usar outro host ou porta local, adicione a URL exata à lista de Redirect URLs.
O fluxo de recuperação também usa o callback com `?next=/redefinir-senha`.
Ao publicar, atualize a Site URL para o domínio público.

## Fluxos implementados

- Cadastro por e-mail e senha, com nome armazenado nos metadados do usuário.
- Confirmação de e-mail pelo callback PKCE do Supabase.
- Login e logout por e-mail e senha.
- Recuperação de senha por e-mail, com resposta neutra para não revelar se um endereço está cadastrado.
- Redefinição de senha somente após retorno pelo link válido do Supabase.
- Renovação de sessão no `proxy.ts` com `auth.getClaims()`.
- Rotas privadas por padrão; usuário não autenticado é enviado para `/login`.
- Após login, retorno à rota privada originalmente solicitada.
- Página `/conta` para consultar o e-mail e atualizar o nome de exibição.
- Tabela `public.perfis`, criada por trigger após o cadastro, com RLS para que cada pessoa consulte e altere somente o próprio perfil.

## Executar localmente

```bash
npm install
npm run dev
```

As fichas continuam persistidas no IndexedDB. A autenticação protege a entrada na
aplicação, mas não migra nem sincroniza fichas locais para a nuvem. Sincronização e
políticas RLS das futuras tabelas de agentes/campanhas são etapas separadas.

## Segurança

- O proxy valida os claims do JWT; não usa `getSession()` como verificação de identidade no servidor.
- As políticas RLS de `perfis` usam `auth.uid()`; usuários anônimos não têm acesso à tabela.
- A atualização do perfil usa a sessão do usuário e as políticas RLS; não há chave administrativa no frontend.
- Nenhuma chave administrativa é enviada ao frontend.
- O alerta do banco sobre `public.rls_auto_enable()` foi tratado revogando EXECUTE de `PUBLIC`, `anon` e `authenticated`; a função continua disponível para o mecanismo interno de event triggers.
- Antes de publicar, habilite confirmação de e-mail e configure SMTP confiável no painel do Supabase.
