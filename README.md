# K.R.I.S

Aplicação web **gratuita, pública e não monetizada** de fichas digitais e gestão de mesas para RPG investigativo paranormal.

> **Nome de trabalho.** "K.R.I.S" é um nome de trabalho temporário (nome/sigla definitiva ainda a definir).

## Status

**Fase 0/1** — fundação e MVP local (offline-first). Ver [`docs/ROADMAP.md`](docs/ROADMAP.md) para o checklist completo por fase.

| Fase | Escopo | Estado |
| --- | --- | --- |
| 0 | Fundação e documentação | em andamento |
| 1 | MVP local + motor de regras testado + wizard + ficha + roll drawer + JSON import/export | planejada |
| 2 | Supabase (Auth/DB/RLS) + links públicos + Homebrew em pacotes JSON | Auth inicial implementado; restante planejado |
| 3 | Campanhas + Escudo do Mestre + Realtime + Iniciativa/Ameaças | planejada |
| 4 | Portrait OBS + PDF `@media print` + regras opcionais + multi-edição | planejada |

## Stack

- **Gerenciador:** `npm`
- **Frontend/Fullstack:** Next.js (App Router) + TypeScript + Tailwind CSS + shadcn/ui
- **Estado e validação:** Zustand + Zod
- **Testes:** Vitest
- **Persistência Fase 1:** IndexedDB via Dexie.js + exportação/importação JSON
- **Backend Fase 2:** Supabase (PostgreSQL + Auth + RLS + Storage + Realtime)
- **PDF futuro:** `@media print`

## Rodando localmente

```bash
npm install
npm run dev
npm run build
npm run lint
npm test
```

Configure o Supabase conforme [`docs/AUTH_SETUP.md`](docs/AUTH_SETUP.md). O arquivo `.env.example` lista as variáveis necessárias; nunca versione `.env.local` nem chaves secret/service_role.

## Estrutura do repositório

```
K.R.I.S/
├── AGENTS.md
├── README.md
├── .env.example
├── docs/
├── src/
└── tests/
```

Detalhes em [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Contribuindo

1. Leia `AGENTS.md` antes de qualquer alteração — ele contém as regras duras do projeto.
2. Rode `npm run lint && npm test && npm run build` antes de abrir um PR.
3. **Nunca abra PR com textos, artes, layouts, ícones ou dados protegidos do livro de regras** (ou de qualquer terceiro): o projeto é **clean-room**. O repositório contém apenas motor de cálculo parametrizado, nomes estruturais, formulários editáveis com campo opcional `referenciaPagina`, exemplos fictícios/genéricos e import/export de pacotes JSON com os dados do próprio usuário.
4. Domínio em português do Brasil (rotas, chaves de JSON, comentários de regras); inglês apenas para nomes obrigatórios de frameworks/APIs.
5. Contribuições com IA devem ser identificadas na descrição do PR.

## Avisos importantes

- **Projeto de fã não oficial.** Este é um projeto independente, gratuito e sem monetização, sem vínculo com autores, editoras, streamers ou quaisquer detentores de direitos do sistema de RPG que o inspira. Não contém material oficial.
- **Conteúdo gerado/assistido por inteligência artificial.** Este projeto contém material gerado/assistido por IA (requisito da Licença da Comunidade para projetos gratuitos com IA).
- **Sem monetização.** Nada neste repositório é cobrado, vendido ou condicionado a pagamento/doação.

## Licença

Sugestão: adotar **MIT apenas para o código original deste repositório**, sem incluir — e sem grant de — direitos sobre o sistema de RPG, seus textos, artes ou marcas, que permanecem com seus respectivos detentores. A escolha final da licença de código deve ser registrada em `LICENSE` pelo mantenedor antes da primeira publicação ampla.
