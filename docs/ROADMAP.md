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
4. Sem código, layout, CSS ou arte de terceiros no repositório (clean-room); textos de Origem e de habilidades de classe podem vir do material de referência, para uso pessoal.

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
- [x] **Homebrew em pacotes JSON**: exportar/importar Compêndio/Homebrew (validação Zod, merge/append)
- [x] Página `/homebrew` completa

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

## Fase 4 — Fechamento v1.0.0

- [x] **Impressão/PDF A4**: estilos `@media print`, ficha completa e visualização compartilhada.
- [x] **Portrait OBS avançado**: transparência, presets, variáveis CSS validadas, controles e atualização remota.
- [x] **Realtime em `public.agentes` e `public.ameacas`**: inscrição e atualização dos dados autorizados em tempo real.
- [x] **Regras opcionais modulares**: seis opções locais, desligadas por padrão, com substituição por ficha e testes.
- [x] **PWA, acessibilidade, segurança e documentação v1.0.0**: manifest, ícones SVG originais, robots, cabeçalhos HTTP, fallbacks e atalho de teclado.
- [x] **Compatibilidade**: `versaoSchema: "1.0.0"` preservado; nenhuma migração SQL ou dependência externa adicionada nesta etapa.

**Critérios de aceite do fechamento:**

1. O manifest e o robots são validados por testes automatizados.
2. A aplicação fornece ícones locais, viewport e cor de tema coerentes com o tema escuro.
3. Os cabeçalhos HTTP básicos são enviados sem impor uma CSP incompatível com a hidratação ou o Realtime.
4. O layout oferece link de salto para o conteúdo; 404 e erro inesperado possuem mensagens em PT-BR.
5. `npm run lint`, `npm test` e `npm run build` passam no commit final.
6. A auditoria estática de segurança registra os achados e as limitações ainda abertas.

## Fase 5 — Interlúdio (especificação)

> **Status:** somente documentação. Nenhuma alteração de schema, UI, persistência ou SQL foi feita nesta fase. A especificação completa está em [`docs/INTERLUDIO.md`](INTERLUDIO.md).

- [x] Registrar a mecânica de refeição, dormir, relaxar, exercitar-se, ler, manutenção e revisar caso
- [x] Definir a matemática de recuperação por condição de descanso e os limites de bônus
- [x] Definir o contrato opcional proposto para `Ficha.interludio`, sem mexer em `versaoSchema: "1.0.0"`
- [ ] Implementar o motor puro em `src/lib/regras/interludio.ts`
- [ ] Cobrir os casos de borda em `tests/regras/interludio.test.ts`
- [ ] Adicionar o painel/aba de Interlúdio na ficha, mobile-first e com modo somente leitura
- [ ] Integrar o resumo ao Portrait e à impressão
- [ ] Validar o campo opcional em IndexedDB, JSON, Supabase e fichas antigas

## Fase 6 — Ferimentos, Morte, Sanidade e Afinidade

> Motor puro em `src/lib/regras/`, estado automático em `ficha.condicoes` com ids `sistema-*` e campos opcionais retrocompatíveis com `versaoSchema: "1.0.0"`.

- [x] **Ferimentos & Morte**: Machucado, Inconsciente, Morrendo (3 turnos), morto e reversão de engano
- [x] **Sanidade**: dano mental com Resistência Mental e SAN temporária, cura limitada ao máximo efetivo
- [x] **Perturbado** abaixo da metade da SAN, sem penalidade mecânica automática
- [x] **Enlouquecendo** a 0 SAN, estabilização em até 3 rodadas e **Insano** injogável (ficha com o mestre)
- [x] **Sanidade na ficha compartilhada e na impressão** (estado mental, SAN atual/máxima e temporária)
- [x] **Afinidade em NEX 50%**: Conhecimento, Energia, Morte e Sangue; escolha permanente e rituais do elemento sem componentes
- [x] **Poderes paranormais (Transcender)**: catálogo de 28 poderes, vaga por ocorrência de Transcender, pré-requisitos por elemento e segunda escolha com Afinidade
- [x] **Rituais (cap. 5)**: círculos e custos, limite por NEX, formas Discente/Verdadeira, Medo, concentração, Custo do Paranormal, sustentação e Sanidade permanente; CRUD e conjuração em três etapas
- [x] **Catálogo de rituais prontos**: 85 entradas no 1º–4º círculo (29/22/17/17), busca sem acentos, filtros por elemento/círculo, conversão com `catalogoId`, 5 rituais de Medo do 4º com trilha e símbolo com fallback para o emblema
- [x] **Tabela 5.1 (1d20)**: catálogo de 20 efeitos narrativos, sorteio determinístico, busca e seleção manual no modal
- [x] **Múltiplos efeitos**: acúmulo com escopos `Fim da cena` / `Fim da missão`, promoção ao enlouquecer, encerramento de cena/missão e alternância manual
- [x] **Efeitos na ficha**: card na aba Descrição, chip no cabeçalho, ações de promover/encerrar/remover e modo somente leitura na ficha compartilhada
- [x] **Portrait/Escudo**: condições `Insanidade #N — Título` continuam visíveis, com duração e quebra de linha no Portrait
- [x] **HUD enxuta**: Morrendo e Enlouquecendo como bolinhas no PV/SAN, cura inline e opções de Insanidade acima da SAN; o dano é alterado pelo jogador na própria barra

**Critérios de aceite (Fase 6):**

1. `npm run lint`, `npm test` e `npm run build` verdes.
2. A regra vive só em `src/lib/regras/`; a UI não recalcula limiares nem dano.
3. Condições livres e as do outro sistema são preservadas ao sincronizar `sistema-*`.
4. Fichas antigas abrem sem migração e sem alterar `versaoSchema`.

## Pós-v1.0.0 — ideias futuras

- ~~Publicar a interface de gerenciamento de pacotes Homebrew em `/homebrew`.~~ **Concluído**: `/homebrew` lista, cria, edita, duplica, exclui, exporta e importa pacotes JSON com validação completa (`src/lib/homebrew/pacotes.ts`, `src/lib/db/homebrew.ts`, `src/components/homebrew/`, `tests/homebrew/pacotes.test.ts`).
- Melhorias incrementais de experiência, desempenho e acessibilidade.
- Expandir testes de integração para cenários de duas contas, OBS e conectividade intermitente.
- Avaliar novas edições ou variantes somente com especificação clean-room própria.

Toda evolução deve preservar a leitura de fichas existentes em `versaoSchema: "1.0.0"`. Qualquer mudança incompatível exige estratégia explícita de migração e versionamento; preferir extensões opcionais e retrocompatíveis.

## Checkpoint de fechamento — v1.0.0

- [x] Fases 1 a 4 implementadas no repositório, com a pendência de interface `/homebrew` explicitada acima.
- [x] Interface de pacotes Homebrew em `/homebrew` entregue (exportar/importar JSON entre navegadores com validação completa, sem Supabase).
- [x] CI verde no commit final de fechamento: `npm run lint`, `npm test` e `npm run build`.
- [ ] Teste operacional de instalação PWA em navegador compatível.
- [ ] Teste manual de login, callback, recuperação de senha e compartilhamento com Supabase configurado.
- [ ] Teste manual de transparência no OBS e atualização Realtime com duas contas.
- [ ] Publicar a tag `v1.0.0` após a validação final.

## Princípios transversais (todas as fases)

- Clean-room: sem código, layout, CSS, ícones ou arte de terceiros. As descrições de Origem (`descricaoLonga`) e as das habilidades de classe prontas (`src/lib/dados/habilidades.ts`) podem reproduzir o material de referência, por decisão do autor: projeto de fã, gratuito, sem monetização e sem redistribuição do livro.
- Aviso de conteúdo com IA e de projeto de fã não oficial sempre visíveis.
- Zero monetização.
- Domínio em PT-BR (Opção B); `npm` como único gerenciador.
- Motor de regras puro e testado; UI nunca calcula regra.
