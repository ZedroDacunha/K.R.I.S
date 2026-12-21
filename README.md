# K.R.I.S

**K.R.I.S** é o nome de trabalho temporário de uma aplicação web gratuita para fichas digitais e gestão de mesas de RPG investigativo paranormal.

> **Status: v1.0.0 — Fases 1 a 4 concluídas.** O formato JSON de ficha permanece em `versaoSchema: "1.0.0"`.

## Recursos entregues

- Fichas locais *offline-first*, persistidas em IndexedDB por meio de Dexie.
- Exportação e importação de fichas JSON com validação estrita e compatibilidade de `versaoSchema: "1.0.0"`.
- Assistente de criação de personagem em quatro etapas.
- Rolagens com gerador criptográfico e resultados detalhados.
- Impressão otimizada em papel A4 e exportação para PDF pelo diálogo de impressão do navegador.
- Autenticação e sincronização opcional na nuvem com Supabase, PostgreSQL e políticas RLS.
- Links compartilháveis de fichas em modo somente-leitura.
- Campanhas, convites, membros e atribuição de agentes.
- Escudo do Mestre com iniciativa, ameaças e atualização em tempo real.
- Portrait para OBS com transparência, presets, atualização remota, rolagens e variáveis CSS validadas.
- Regras opcionais modulares, desligadas por padrão e configuráveis globalmente ou por ficha, sem alterar o JSON da ficha.
- Manifest PWA instalável, ícones SVG locais, páginas de fallback e melhorias de acessibilidade.

**Nota de escopo:** a estrutura de dados para pacotes Homebrew em JSON existe, mas a rota de interface `/homebrew` não está presente nesta revisão do repositório. Ela não deve ser considerada uma tela publicada da versão 1.0.0 até ser implementada.

## Tecnologias

- **Gerenciador:** npm.
- **Aplicação:** Next.js App Router, React e TypeScript.
- **Estilos:** Tailwind CSS com tokens CSS.
- **Estado e validação:** Zustand e Zod.
- **Persistência local:** IndexedDB com Dexie.
- **Serviços opcionais:** Supabase Auth, PostgreSQL, RLS e Realtime.
- **Testes:** Vitest.

## Executar localmente

Requisitos: Node.js compatível com a versão definida no workflow de CI e npm.

```bash
npm install
npm run dev
```

Validação do projeto:

```bash
npm run lint
npm test
npm run build
```

O armazenamento de fichas é local e offline-first. As funcionalidades de autenticação, sincronização, compartilhamento remoto, campanhas e Realtime dependem da configuração do Supabase. **Atenção:** a auditoria desta revisão identificou que o proxy de autenticação ainda redireciona rotas locais protegidas para `/login` quando as variáveis do Supabase não estão configuradas; portanto, o uso integral de todas as telas sem Supabase ainda requer esse ajuste.

## Variáveis de ambiente

Crie `.env.local` a partir de `.env.example` para habilitar recursos remotos. Na Vercel, cadastre as mesmas variáveis nas configurações do projeto:

| Variável | Finalidade |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | URL pública do projeto Supabase. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Chave publicável do Supabase, protegida por RLS. |
| `NEXT_PUBLIC_APP_URL` | URL pública da aplicação, sem barra final. |

O núcleo de armazenamento local não precisa de credenciais Supabase. Nunca coloque chaves secretas, `service_role` ou credenciais administrativas em variáveis `NEXT_PUBLIC_*`, no navegador ou no repositório. Nunca versione `.env.local`.

## Publicação na Vercel

1. Envie o repositório ao GitHub e importe-o na [Vercel](https://vercel.com/).
2. Mantenha o framework como Next.js e o comando de build padrão (`npm run build`).
3. Cadastre `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` e `NEXT_PUBLIC_APP_URL` nas variáveis de ambiente da Vercel.
4. Faça o deploy e copie o domínio atribuído, por exemplo `https://seu-site.vercel.app`.
5. No painel do Supabase, abra **Authentication → URL Configuration** e adicione o domínio de produção às **Redirect URLs**:
   `https://seu-site.vercel.app/**`
6. Configure também a URL principal do site para o domínio de produção e valide login, callback, recuperação de senha e links compartilhados.

## Supabase gratuito

**Aviso prático:** projetos do plano gratuito do Supabase podem ser pausados automaticamente após aproximadamente uma semana sem uso. Antes de uma sessão de RPG, confira o estado do projeto e, se estiver pausado, reative-o pelo painel do Supabase. A reativação pode levar alguns minutos.

## Avisos obrigatórios

> **PROJETO DE FÃ NÃO OFICIAL.** K.R.I.S é independente e não possui vínculo, patrocínio ou aprovação dos autores, editoras, empresas ou detentores dos direitos das obras que possam inspirar seu uso.

> **100% GRATUITO E SEM MONETIZAÇÃO.** O projeto não cobra pelo acesso, não vende recursos e não condiciona funcionalidades a pagamentos ou doações.

> **MODO CLEAN-ROOM.** O repositório não deve conter textos, artes, criaturas, fichas prontas ou código copiados de terceiros. Os exemplos são genéricos e os dados de personagens pertencem aos usuários. A licença MIT é sugerida exclusivamente para o código original deste repositório; ela não concede direitos sobre marcas, sistemas, textos, artes ou propriedades intelectuais de terceiros.

> **USO DE INTELIGÊNCIA ARTIFICIAL.** Este projeto contém código e material gerados ou assistidos por ferramentas de inteligência artificial.

## Estrutura e contribuição

- `src/lib/regras/`: lógica pura e testável do domínio.
- `src/lib/config/`: configurações locais e persistência de preferências.
- `src/schemas/`: contratos Zod, incluindo o formato da ficha.
- `supabase/migrations/`: histórico das migrações já aplicadas.
- `tests/`: testes automatizados.

Leia `AGENTS.md`, `docs/ARCHITECTURE.md` e `docs/RULES_SPEC.md` antes de propor mudanças. Não altere `src/schemas/ficha.ts` nem a versão do documento de ficha sem uma especificação e autorização próprias. Não introduza dependências sem aprovação. Contribuições assistidas por IA devem ser identificadas na descrição do pull request.
