# ROADMAP.md — Fases do projeto K.R.I.S

> Nome de trabalho temporário; subtítulo/sigla a definir. Projeto de fã **não oficial**, gratuito e sem monetização, com material gerado/assistido por IA.

Legenda: `[ ]` pendente · `[x]` concluído. Cada fase só é considerada encerrada quando **todos** os critérios de aceite forem atendidos.

---

## Fase 0 — Fundação e Docs

- [ ] Inicializar projeto Next.js (App Router) + TypeScript com **npm**
- [ ] Configurar Tailwind CSS + shadcn/ui + tema escuro com tokens em `globals.css`
- [ ] Configurar Zustand, Zod e Vitest
- [ ] Criar `AGENTS.md`
- [ ] Criar `docs/RULES_SPEC.md` (matemática da base da 1ª edição)
- [ ] Criar `docs/ARCHITECTURE.md` (pastas, rotas, schema JSON, Supabase, tokens)
- [ ] Criar `docs/ROADMAP.md` (este arquivo)
- [ ] Criar `README.md` com avisos (fã não oficial, IA, não monetização, licença)
- [ ] Criar `.env.example` e `.gitignore`
- [ ] Estrutura de pastas de `src/` e `tests/` conforme `docs/ARCHITECTURE.md`
- [ ] CI mínima: `npm run lint`, `npm test`, `npm run build`

**Critérios de aceite (Fase 0):**

1. `npm install && npm run dev` sobe a home com tema escuro responsivo.
2. `npm run lint`, `npm test` e `npm run build` verdes.
3. Os 7 documentos de fundação existem e são coerentes entre si.
4. Nenhum conteúdo protegido de terceiros no repositório (clean-room).

---

## Fase 1 — MVP local + motor de regras testado

- [ ] **Motor de regras puro** (`src/lib/regras/`) conforme `docs/RULES_SPEC.md`
  - [ ] `progressao.ts`: passo, G, limitePePorTurno (borda `NEX 99%` explícita)
  - [ ] `teste.ts`: `Nd20kh1` / `2d20kl1` (atributo 0), graus de treinamento com trava de NEX (35%/70%)
  - [ ] `rng.ts`: PRNG via `crypto.getRandomValues`, injetável nos testes
  - [ ] `expressoes.ts`: parser de dano/crítico (`2d6+4`) com multiplicador crítico (multiplica só a quantidade de dados `N`) e erros em PT-BR
  - [ ] `classes.ts` + `transcender.ts`: PV/PE/Sanidade por classe, `niveisTranscender`, `sobrescreverMax`
  - [ ] `defesa.ts`: `10 + agi`, DT `10 + limitePePorTurno + pre`, deslocamento 9 m / 6 quadros
  - [ ] `inventario.ts`: carga `5 * for` (borda `for === 0` → 2), sobrecarga até o dobro sem travar
- [ ] **Tabelas de dados** (`src/lib/dados/`): 28 perícias com `somenteTreinada`, atributos, classes, passos de NEX
- [ ] **Registro multi-edição** (`src/lib/edicoes/`): adaptador `op-1e` registrado; resolverEdicao com erro PT-BR
- [ ] **Testes Vitest** cobrindo todos os casos de borda e os 3 exemplos validados à mão do `RULES_SPEC`
- [ ] **Schemas Zod** da ficha (`versaoSchema: "1.0.0"`, `edicaoId: "op-1e"`) incluindo `subclasse`, `avatarUrl`, `patente`/`prestigio`, `deslocamento`, `modificadores`, `temporario` nos vitais + validação de importação
- [ ] **Persistência local**: Dexie (fichas, homebrew, preferências)
- [ ] **Wizard de criação** (`/agentes/novo`): atributos (4 pontos, máx. 3, redução 1→0), classe, origem, perícias iniciais
- [ ] **Ficha interativa** (`/agentes/[id]`): vitais, atributos, perícias, ataques, habilidades, rituais, inventário, condições, notas, campo opcional `referenciaPagina`
- [ ] **Roll Drawer**: rolagens de teste, grau de treinamento, expressões de dano/crítico
- [ ] **Lista de fichas** (`/agentes`) com busca/organização básica
- [ ] **Exportação/importação JSON** de fichas (roundtrip validado por Zod)
- [ ] **Tema**: cor de destaque personalizável por usuário (tokens CSS + `temaStore`), cores sutis de PV/PE/Sanidade
- [ ] Patente/Prestígio/limites de categoria: exibição e edição livres, **sem bloqueio automático**

**Critérios de aceite (Fase 1):**

1. Todos os cenários do `RULES_SPEC.md` §13 passam em testes automatizados (incluindo NEX 99%, atributo 0, for 0, Transcender, sobrescreverMax).
2. É possível criar uma ficha do zero no wizard, editá-la, fechar o navegador, reabrir e tê-la intacta (IndexedDB).
3. Exportar uma ficha para JSON e importá-la em outro navegador reproduz o mesmo estado (roundtrip).
4. Importação de JSON inválido (versão/edição desconhecidas, campos corrompidos) mostra erro claro em PT-BR e não corrompe dados.
5. A ficha é usável em celular e desktop, no tema escuro, com contraste legível em sessão.
6. Nenhuma fórmula de regra hardcoded na UI (auditoria: `src/lib/regras/` é fonte única).
7. `npm run lint`, `npm test`, `npm run build` verdes.

---

## Fase 2 — Supabase (Auth/DB/RLS) + links públicos + Homebrew em pacotes JSON

- [ ] Provisionar projeto Supabase gratuito e configurar `.env` local (nunca commitar chaves)
- [ ] Auth por `@supabase/ssr` (client/server/middleware de sessão)
- [ ] Migrações SQL: `perfis`, `agentes`, `campanhas`, `campanha_membros`, `campanha_atribuicoes`, `compartilhamentos`, `homebrew_pacotes`
- [ ] Políticas RLS: padrão negar tudo + policies explícitas por tabela (testar com usuário anônimo/logado)
- [ ] Sincronização de fichas: local (Dexie) continua fonte do MVP; nuvem como espelho/opcional com resolução de conflitos simples (última escrita)
- [ ] **Links públicos** de ficha (somente-leitura) via `compartilhamentos` + função RPC `obter_ficha_por_token` (`SECURITY DEFINER`) — sem leitura direta aberta
- [ ] Storage `avatares` com política de escrita apenas do dono
- [ ] **Homebrew em pacotes JSON**: exportar/importar Compêndio/Homebrew (validação Zod, merge/append)
- [ ] Página `/homebrew` completa

**Critérios de aceite (Fase 2):**

1. Cadastro, login e logout funcionam; dados de usuário não aparecem para outros usuários (verificado com RLS).
2. Uma ficha sincronizada abre em outro dispositivo da mesma conta.
3. Link público abre em aba anônima em modo somente-leitura, sem autenticação.
4. Pacote homebrew exportado em um navegador importa em outro com validação completa.
5. Modo offline continua funcionando (Fase 1 não regride) sem Supabase configurado.
6. `npm run lint`, `npm test`, `npm run build` verdes.

> ⚠️ **Aviso do plano gratuito do Supabase:** projetos gratuitos são **pausados após ~1 semana sem uso**; basta **reativá-los no painel** — normalmente **não** é necessário reenviar o `.env` (só atualizar se novas chaves forem geradas). A reativação pode levar alguns minutos. Considerar isso em testes prolongados e na documentação de contribuição.

---

## Fase 3 — Campanhas + Escudo do Mestre + Realtime + Iniciativa/Ameaças + Portrait



- [x] `/campanhas`: criar mesa, convidar jogadores, papéis (mestre/jogador)
- [x] Atribuição de fichas à campanha (políticas RLS por membro)
- [x] **Escudo do Mestre**: painel de sessão com rodada, iniciativa e ameaças
- [x] Tabela `sessoes_escudo` + **Supabase Realtime** sincronizando o escudo
- [x] Janela `/portrait/[id]`: overlay local/compartilhado, controles de OBS, transparência e atualização
- [x] Iniciativa ordenada e ameaças com estados básicos (nomes/valores livres, sem bestiário oficial)

**Critérios de aceite (Fase 3):**

1. Duas contas na mesma campanha veem o escudo atualizar em tempo real (Realtime).
2. Quem não é membro não lê nem escreve na campanha (RLS testado).
3. A janela do escudo funciona em segundo monitor/tablet durante sessão simulada.
4. Nenhum dado de criatura/oficial incluído no repositório (exemplos fictícios apenas).
5. `npm run lint`, `npm test`, `npm run build` verdes.

---

## Fase 4 — PDF + regras opcionais + multi-edição madura

- [x] **Portrait OBS transparente** (`/portrait/[id]`): entregue na Fase 3; refinamentos visuais futuros são incrementais
- [ ] **PDF** por `@media print` / impressão estilizada da ficha
- [ ] **Regras opcionais/suplementos** (escopo futuro do `RULES_SPEC`): Pontos de Determinação, mecânicas de terror/medo, recursos contados — cada uma com especificação própria antes da implementação
- [ ] **Arquitetura multi-edição madura**: segunda edição registrada como prova de conceito do adaptador (somente se houver definição clean-room própria)
- [ ] Tema claro opcional (tokens já preparados)
- [ ] Patente/Prestígio com limites de categoria opcionais (se a especificação assim definir; padrão continua livre)

**Critérios de aceite (Fase 4):**

1. A janela de portrait renderiza com fundo transparente aceito pelo OBS e atualiza ao vivo.
2. A impressão da ficha gera PDF legível em A4 com o tema escuro tratado para impressão.
3. Regras opcionais estão especificadas em documento próprio e cobertas por testes ao serem implementadas.
4. O registro de edições continua backwards-compatível (`op-1e` intocado e testado).
5. `npm run lint`, `npm test`, `npm run build` verdes.

---

## Checkpoint de fechamento — v0.3.0 (Fase 3)

Implementação entregue em branch/PR. Antes de criar a tag estável, concluir a validação operacional:

- [ ] CI verde no commit final: `npm run lint`, `npm test` e `npm run build`, sem `.env`.
- [ ] Teste local offline: abrir Portrait pela ficha e confirmar atualização após alterar PV/PE/Sanidade.
- [ ] Teste OBS anônimo: usar token ativo, abrir URL em aba anônima e confirmar ausência de controles/menu e transparência.
- [ ] Teste com duas contas: convites, revogação, vínculo de ficha, iniciativa, rolagens, visibilidade de ameaças e Presence.
- [ ] Criar e publicar a tag `v0.3.0` após todos os itens acima.

## Princípios transversais (todas as fases)

- Clean-room: sem código, layout, CSS, ícones ou arte de terceiros; sem textos do livro; sem nomes protegidos da narrativa.
- Aviso de conteúdo com IA e de projeto de fã não oficial sempre visíveis.
- Zero monetização.
- Domínio em PT-BR (Opção B); `npm` como único gerenciador.
- Motor de regras puro e testado; UI nunca calcula regra.
