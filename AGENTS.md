# AGENTS.md — Manual operacional para agentes de código

Este arquivo é obrigatório para qualquer agente (humano ou IA) que atue neste repositório. Em caso de conflito, este arquivo e `docs/RULES_SPEC.md` prevalecem sobre qualquer instrução vaga ou genérica.

## 1. Objetivo do projeto

**K.R.I.S** (nome de trabalho temporário; subtítulo/sigla ainda a definir) é uma aplicação web **gratuita, pública e não monetizada** de fichas digitais e gestão de mesas para RPG investigativo paranormal.

- Projeto de fã **não oficial**, sem vínculo com autores, editoras, streamers ou quaisquer detentores de direitos do sistema de RPG que inspira o projeto.
- **Fase 1 (MVP):** 100% local (offline-first), dados persistidos no navegador via IndexedDB, com exportação/importação JSON.
- **Fase 2 em diante:** multiusuário gratuito via Supabase (Auth + Postgres + RLS + Storage + Realtime).
- Público-alvo: mestres e jogadores de RPG investigativo que precisam de fichas legíveis durante sessões (tema escuro, mobile e desktop).

## 2. Stack e gerenciador de pacotes

- **Gerenciador: `npm` — obrigatório.** Não usar yarn, pnpm ou bun; não commitar lockfiles de outros gerenciadores.
- Next.js (App Router) + TypeScript + Tailwind CSS + shadcn/ui
- Estado: **Zustand** · Validação: **Zod**
- Testes unitários: **Vitest**
- Persistência Fase 1: **IndexedDB via Dexie.js** + exportação/importação JSON
- Backend Fase 2: **Supabase** (PostgreSQL + Auth + RLS + Storage + Realtime)
- Exportação PDF futura: `@media print` / impressão estilizada

Comandos padrão: `npm install`, `npm run dev`, `npm run build`, `npm run lint`, `npm test`.

## 3. Convenção de idioma — PT-BR (Opção B)

Todo o **domínio** do projeto é em português do Brasil:

- Textos da interface e mensagens de erro exibidas ao usuário.
- Rotas: `/agentes`, `/agentes/novo`, `/agentes/[id]`, `/campanhas`, `/homebrew`, `/portrait/[id]`.
- Chaves do JSON da ficha: `versaoSchema`, `edicaoId`, `atributos`, `progressao`, `vitais`, `pericias`, `ataques`, `habilidades`, `rituais`, `inventario`, `condicoes`, `notas`, entre outras documentadas em `docs/ARCHITECTURE.md`.
- Nomes de arquivos de domínio (ex.: `src/lib/regras/progressao.ts`) e comentários que explicam regras.

Em inglês **apenas** os nomes obrigatórios de frameworks, APIs, bibliotecas e scripts padrão (`page.tsx`, `layout.tsx`, `globals.css`, `useState`, `NEXT_PUBLIC_SUPABASE_URL` etc.). Não misturar idiomas em chaves de domínio nem em textos visíveis.

## 4. Regras duras: clean-room, Licença da Comunidade e não monetização

Estas regras são inegociáveis:

1. **Clean-room total.** Proibido copiar código-fonte, layout, CSS, ícones ou arte do C.R.I.S. ou de qualquer outro site/repositório. Especificação própria, implementação própria.
2. **Uso pessoal do material de referência:** por decisão do autor, os textos das Origens (campo `descricaoLonga` de `src/lib/regras/origens.ts`) e as descrições das habilidades de classe prontas (`src/lib/dados/habilidades.ts`) podem reproduzir o material de referência, e nomes de facções podem aparecer nesses textos. Continua proibido: reproduzir o livro de regras inteiro, blocos de ficha de criaturas oficiais, artes oficiais e qualquer uso comercial ou redistribuição do material — inclusive na descrição da origem do nome K.R.I.S (tratá-lo apenas como sigla/nome de trabalho neutro, sem explicar a sigla).
3. **O que o repositório pode conter:** motor de cálculo parametrizado (regras matemáticas), nomes estruturais (atributos, classes e perícias), descrições de Origem (`descricaoLonga`) e de habilidades de classe do material de referência (uso pessoal), `descricaoCurta` autoral, formulários editáveis com campo opcional `referenciaPagina`, exemplos fictícios/genéricos para teste e o sistema de importação/exportação local de pacotes JSON (Compêndio/Homebrew) para o próprio usuário carregar seus dados.
4. **Aviso de IA obrigatório.** O README e a interface devem manter o aviso explícito de que o projeto contém material gerado/assistido por inteligência artificial (requisito da Licença da Comunidade para projetos gratuitos com IA). Nunca remover esse aviso.
5. **Não monetização.** Nada de paywall, cobrança, doação vinculada a recurso, venda, assinatura, moeda ou patrocínio que condicione acesso a funcionalidades.
6. Todo PR que viole estas regras deve ser fechado com comentário apontando esta seção.

## 5. Arquitetura: funções puras separadas da UI

- Toda a matemática de regras vive em `src/lib/regras/` como **funções puras**: sem `fetch`, sem estado global, sem tocar DOM, sem Dexie, sem Supabase. Entrada → saída determinística.
- Tabelas estáticas de dados (perícias, atributos, classes, passos de NEX) ficam em `src/lib/dados/`.
- A UI (`src/app`, `src/components`) apenas orquestra: chama o motor, renderiza, persiste.
- Comentários que explicam a matemática ficam junto da função, em PT-BR.
- **Nenhuma fórmula de regra hardcoded em componente.** Se a UI precisa de um número, ela pergunta ao motor.

## 6. Validação com Zod

- Todo dado que entra ou sai do app (formulário, importação JSON, payload Supabase) passa por schema Zod em `src/schemas/`.
- O schema Zod é a fonte de verdade executável do formato JSON; `docs/ARCHITECTURE.md` documenta o contrato humano.
- Mensagens de validação em PT-BR.
- A importação de JSON rejeita arquivos com `versaoSchema` desconhecido ou `edicaoId` não registrado, com erro claro em PT-BR.

## 7. Padrão multi-edição

- O schema nasce versionado: `versaoSchema: "1.0.0"` e `edicaoId: "op-1e"` (base da 1ª edição).
- Regras parametrizadas por edição em `src/lib/edicoes/` no padrão adaptador/registro: cada edição registra seu conjunto de funções de cálculo sob um `edicaoId`.
- Nunca espalhar `if (edicaoId === ...)` pela UI; resolva a edição uma vez (registro) e passe o adaptador adiante.
- Adicionar uma nova edição = novo diretório + entrada no registro; **nunca** alterar o comportamento do `op-1e` sem atualizar `docs/RULES_SPEC.md` e os testes no mesmo PR.

## 8. Tema escuro e cor de destaque

- Tema escuro é o padrão e o único da Fase 1. Tema claro fica previsto apenas como evolução futura opcional — não implementar agora.
- Cor de destaque **personalizável pelo usuário** via variáveis CSS / tokens semânticos de tema (`--accent` etc.). Nunca hardcodar a cor de destaque em componentes; use sempre tokens.
- Cores sutis por estado vital (PV, PE, Sanidade) e por categoria/elemento também são tokens de tema.
- Legibilidade durante sessões de RPG é prioridade: contraste alto, responsivo para celular e desktop.

## 9. Testes (Vitest)

- As funções puras de `src/lib/regras/` são **obrigatoriamente** cobertas por testes em `tests/` (espelhando a estrutura de `src/`).
- Todo caso de borda de `docs/RULES_SPEC.md` vira teste automatizado: NEX 99%, `atributo === 0`, `for === 0`, `niveisTranscender`, `sobrescreverMax`, limites de grau de treinamento por NEX, carga/sobrecarga.
- `npm test` deve passar antes de qualquer commit ou PR.
- `describe`/`it` em PT-BR.
- O RNG deve ser injetável como parâmetro nos testes (função padrão usa `crypto.getRandomValues`), para testes determinísticos.

## 10. Checklist obrigatório antes de concluir qualquer PR/tarefa

- [ ] `npm run lint` sem erros
- [ ] `npm test` verde
- [ ] `npm run build` conclui com sucesso
- [ ] Sem código, layout, CSS, ícones ou arte de terceiros no diff; texto do material de referência **somente** em `descricaoLonga` e no catálogo de habilidades de classe (clean-room verificado)
- [ ] Domínio em PT-BR; inglês apenas para APIs/nomes obrigatórios
- [ ] Nenhuma fórmula de regra hardcoded na UI (motor em `src/lib/regras/` como funções puras)
- [ ] Todo dado de entrada/saída validado por Zod
- [ ] Chaves e estruturas aderentes a `docs/ARCHITECTURE.md`
- [ ] Tema usando tokens CSS (nenhuma cor de destaque hardcoded)
- [ ] `docs/RULES_SPEC.md` atualizado se a matemática mudou
- [ ] `docs/ROADMAP.md`/`README.md` atualizados se o status de fase mudou
- [ ] Aviso de projeto de fã não oficial e aviso de conteúdo com IA preservados
- [ ] Nada de monetização ou conteúdo protegido adicionado
