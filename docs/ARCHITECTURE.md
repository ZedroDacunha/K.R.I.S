# ARCHITECTURE.md — Arquitetura do projeto K.R.I.S

> Documento técnico de estrutura. Contrato executável dos dados: `src/schemas/` (Zod). Contrato de regras: `docs/RULES_SPEC.md`. Projeto de fã não oficial, gratuito, sem monetização, com material gerado/assistido por IA.

## 1. Princípios

1. **Motor puro, UI orquestradora:** toda matemática de regras é função pura em `src/lib/regras/`; componentes nunca calculam regras.
2. **Domínio em PT-BR** (Opção B): rotas, chaves de JSON, nomes de arquivos de domínio, comentários de regras e textos de interface.
3. **Multi-edição desde o dia 1:** `versaoSchema` + `edicaoId` + registro de adaptadores.
4. **Offline-first (Fase 1)** com persistência local (Dexie) e portabilidade total via JSON; **Supabase (Fase 2)** como evolução opcional para multiusuário.
5. **Tema escuro por tokens CSS** com cor de destaque personalizável pelo usuário.

## 2. Árvore de pastas completa

```
K.R.I.S/
├── AGENTS.md                     # manual operacional para agentes de código
├── README.md
├── .env.example
├── .gitignore
├── next.config.ts
├── package.json                  # gerenciador: npm
├── tsconfig.json
├── vitest.config.ts
├── docs/
│   ├── RULES_SPEC.md             # matemática da base da 1ª edição (op-1e)
│   ├── ARCHITECTURE.md           # este arquivo
│   └── ROADMAP.md                # fases e critérios de aceite
├── public/
│   └── …                         # assets próprios (sem arte oficial de terceiros)
├── src/
│   ├── app/
│   │   ├── layout.tsx            # layout raiz (tema escuro, providers)
│   │   ├── page.tsx              # home
│   │   ├── globals.css           # tokens CSS do tema escuro
│   │   ├── agentes/
│   │   │   ├── page.tsx          # lista de fichas
│   │   │   ├── novo/page.tsx     # wizard de criação
│   │   │   └── [id]/page.tsx     # ficha interativa
│   │   ├── campanhas/page.tsx    # gestão de mesas
│   │   ├── homebrew/page.tsx     # Compêndio/Homebrew (pacotes JSON)
│   │   └── portrait/[id]/page.tsx # retrato para OBS (Fase 4)
│   ├── components/
│   │   ├── ui/                   # componentes shadcn/ui
│   │   ├── layout/               # cabeçalho, navegação, shell responsivo
│   │   ├── ficha/                # blocos da ficha (vitais, perícias, ataques…)
│   │   ├── wizard/               # etapas de criação de personagem
│   │   ├── roll/                 # Roll Drawer (rolagens e expressões)
│   │   └── tema/                 # seletor de cor de destaque, tokens visuais
│   ├── lib/
│   │   ├── regras/               # FUNÇÕES PURAS (sem IO, sem estado, RNG injetável)
│   │   │   ├── motor.ts          # fachada que resolve a edição e expõe o motor
│   │   │   ├── progressao.ts     # passo, G, limitePePorTurno (borda 99%)
│   │   │   ├── teste.ts          # Nd20kh1 / 2d20kl1, graus de treinamento
│   │   │   ├── classes.ts        # PV/PE/Sanidade, perícias iniciais
│   │   │   ├── transcender.ts    # niveisTranscender e penalidade de Sanidade
│   │   │   ├── vitais.ts         # PV/PE/Sanidade (inclui sobrescreverMax)
│   │   │   ├── defesa.ts         # Defesa, DT de Rituais, deslocamento
│   │   │   ├── inventario.ts     # carga máxima e estados de sobrecarga
│   │   │   ├── expressoes.ts     # parser/avaliador de dano e crítico
│   │   │   └── rng.ts            # PRNG via crypto.getRandomValues (injetável)
│   │   ├── dados/                # tabelas estáticas (nomes estruturais)
│   │   │   ├── atributos.ts      # 5 atributos e rótulos PT-BR
│   │   │   ├── pericias.ts       # 28 perícias + somenteTreinada
│   │   │   ├── classes.ts        # combatente | especialista | ocultista
│   │   │   └── nex.ts            # lista de passos de NEX (5..95 + 99)
│   │   ├── edicoes/              # registro/adaptadores por edição
│   │   │   ├── registro.ts       # interface Edicao + registro global
│   │   │   └── op-1e/            # adaptador da base da 1ª edição
│   │   │       ├── index.ts      # exporta a Edicao registrada como "op-1e"
│   │   │       └── …             # ligações para src/lib/regras + src/lib/dados
│   │   ├── db/                   # persistência Fase 1 (Dexie/IndexedDB)
│   │   │   ├── indice.ts         # definição do banco Dexie
│   │   │   ├── fichas.ts         # CRUD de fichas locais
│   │   │   ├── exportar.ts       # exportação JSON
│   │   │   └── importar.ts       # importação JSON (valida com Zod)
│   │   └── supabase/             # Fase 2 (inerte na Fase 1)
│   │       ├── client.ts         # createBrowserClient (@supabase/ssr)
│   │       └── server.ts         # createServerClient (@supabase/ssr)
│   ├── schemas/                  # Zod — fonte de verdade executável
│   │   ├── ficha.ts              # schema da ficha (versaoSchema 1.0.0)
│   │   ├── homebrew.ts           # pacote Compêndio/Homebrew
│   │   └── compartilhamento.ts   # payloads de link público (Fase 2)
│   └── store/                    # Zustand
│       ├── fichaStore.ts         # estado editável da ficha aberta
│       ├── temaStore.ts          # cor de destaque e preferências de tema
│       └── sessaoStore.ts        # estado da sessão/mesa (Fase 3)
├── tests/
│   ├── regras/                   # motor puro (casos de borda obrigatórios)
│   │   ├── progressao.test.ts
│   │   ├── teste.test.ts
│   │   ├── classes.test.ts
│   │   ├── transcender.test.ts
│   │   ├── inventario.test.ts
│   │   └── expressoes.test.ts
│   ├── schemas/                  # validação Zod (entradas/saídas)
│   ├── db/                       # export/import roundtrip
│   └── edicoes/                  # registro resolve "op-1e" corretamente
└── supabase/                     # Fase 2: rascunhos de migração SQL
    └── migrations/               # tabelas, RLS, storage, realtime
```

> Observação de nomenclatura: em `vitais.ts` ficam as funções de máximo/atual de PV, PE e Sanidade (incluindo `sobrescreverMax`); `defesa.ts` concentra Defesa, DT e deslocamento.

## 3. Mapa de rotas (PT-BR)

| Rota | Arquivo | Descrição | Fase |
| --- | --- | --- | --- |
| `/` | `src/app/page.tsx` | Home / painel inicial | 1 |
| `/agentes` | `src/app/agentes/page.tsx` | Lista de fichas ("agentes") | 1 |
| `/agentes/novo` | `src/app/agentes/novo/page.tsx` | Wizard de criação | 1 |
| `/agentes/[id]` | `src/app/agentes/[id]/page.tsx` | Ficha interativa | 1 |
| `/campanhas` | `src/app/campanhas/page.tsx` | Gestão de mesas/campanhas | 3 |
| `/homebrew` | `src/app/homebrew/page.tsx` | Compêndio/Homebrew (import/export JSON) | 2 |
| `/portrait/[id]` | `src/app/portrait/[id]/page.tsx` | Retrato transparente para OBS | 4 |

Rotas futuras previstas (não implementar antes da fase): `/escudo/[campanhaId]` (Escudo do Mestre, Fase 3), `/config` (preferências de tema, pode viver na home).

Todas as rotas usam `layout.tsx` raiz com tema escuro e navegação responsiva (celular e desktop).

## 4. Schema JSON da ficha (comentado)

Fonte de verdade executável: `src/schemas/ficha.ts` (Zod). O JSON abaixo é o contrato de importação/exportação (estilo JSONC apenas para leitura; o arquivo exportado é JSON válido, sem comentários).

```jsonc
{
  // Versão do formato do documento. Migrações futuras checam este valor.
  "versaoSchema": "1.0.0",

  // Identificador da edição de regras usada pelo motor de cálculo.
  // Registrado em src/lib/edicoes/registro.ts (Fase 1: apenas "op-1e").
  "edicaoId": "op-1e",

  // Metadados da ficha
  "id": "uuid-v4-gerado-localmente",
  "criadoEm": "2026-12-19T00:00:00.000Z",   // ISO 8601
  "atualizadoEm": "2026-12-19T00:00:00.000Z",
  "nome": "Exemplo Fictício",               // nome do personagem (fictício)
  "jogador": "Nome do Jogador",
  "classe": "combatente",                    // "combatente" | "especialista" | "ocultista"
  "origem": "Exemplo Genérico",              // nome livre/fictício da origem
  "subclasse": null,                         // string | null — trilha/especialização (opcional)
  "avatarUrl": null,                         // string | null — avatar (Fase 2: Storage)
  "referenciaPagina": null,                  // OPCIONAL: página do material do próprio usuário
  "patente": "Recruta",                      // livre/editável; sem bloqueio automático na Fase 1 (RULES_SPEC §14)
  "prestigio": 0,                            // inteiro >= 0; livre/editável (RULES_SPEC §14)

  // Atributos (inteiros >= 0). Criação: base 1, 4 pontos, máx. 3 (RULES_SPEC §3)
  "atributos": {
    "agi": 2,
    "for": 1,
    "int": 2,
    "pre": 1,
    "vig": 3
  },

  // Progressão (RULES_SPEC §5 e §9)
  "progressao": {
    "nex": 35,                 // passos: 5..95 (de 5 em 5) + 99
    "passo": 7,                // derivado do NEX (1-based)
    "g": 6,                    // derivado: aumentos após 5%
    "limitePePorTurno": 7,     // derivado: floor(nex/5); 20 em nex 99
    "niveisTranscender": [30]  // apenas passos >= 10 (exclui 5%); efeito em n <= nex
  },

  // Deslocamento e modificadores — entradas explícitas das fórmulas (RULES_SPEC §6, §7, §10)
  "deslocamento": 9,                         // metros (padrão 9 = 6 quadrados)
  "modificadores": {
    "defesa": 0,
    "dtRitual": 0,
    "cargaBonus": 0,
    "deslocamento": 0                        // todos inteiro, padrão 0
  },

  // Estados vitais (RULES_SPEC §8, §9, §10)
  "vitais": {
    "pv": {
      "atual": 65,             // valor corrente (int >= 0)
      "max": 65,               // máximo efetivo (sobrescreverMax ?? calculado)
      "temporario": 0,         // inteiro >= 0; NÃO altera max nem sobrescreverMax (RULES_SPEC §10)
      "sobrescreverMax": null  // OPCIONAL: override manual (int >= 0) p/ homebrew
    },
    "pe": {
      "atual": 21,
      "max": 21,
      "temporario": 0,
      "sobrescreverMax": null
    },
    "sanidade": {
      "atual": 27,
      "max": 27,               // já desconta niveisTranscender aplicados; piso 0 (RULES_SPEC §9)
      "temporario": 0,
      "sobrescreverMax": null
    }
  },

  // Perícias: mapa chave (PT-BR, RULES_SPEC §11) -> estado
  "pericias": {
    "pontaria": {
      "grau": "treinado",       // "destreinado" | "treinado" | "veterano" | "expert"
      "atributo": "agi",        // vínculo padrão da tabela; SOBRESCREVÍVEL (§10)
      "bonus": 0                // bônus extras livres (int; pode ser negativo)
    },
    "investigacao": { "grau": "treinado", "atributo": "int", "bonus": 0 },
    "ocultismo":    { "grau": "destreinado", "atributo": "int", "bonus": 0 }
    // …demais perícias da ficha; ausentes = tratadas como destreinadas com bônus 0
  },

  // Ataques: expressões conforme RULES_SPEC §4.4
  "ataques": [
    {
      "id": "uuid",
      "nome": "Exemplo Genérico de Arma",
      "dano": "1d8+3",          // parser de expressão; inválido -> erro Zod
      "critico": "19-20",       // texto livre do período crítico
      "multiplicadorCritico": 2, // inteiro >= 2 (opcional, padrão 2); multiplica só a quantidade de dados N (RULES_SPEC §4.4)
      "alcance": "Corpo a corpo",
      "observacao": ""
    }
  ],

  // Habilidades da classe/origem (textos do USUÁRIO; nunca texto do livro)
  "habilidades": [
    { "id": "uuid", "nome": "Habilidade Exemplo", "descricao": "", "custo": null, "referenciaPagina": null }
  ],

  // Rituais (ocultistas): DT derivada em runtime (RULES_SPEC §6)
  "rituais": [
    { "id": "uuid", "nome": "Ritual Exemplo", "elemento": "conhecimento", "custoPe": 3, "descricao": "", "referenciaPagina": null }
  ],

  // Inventário (RULES_SPEC §7): espacosMax derivado de `for`
  "inventario": {
    "itens": [
      {
        "id": "uuid",
        "nome": "Item Exemplo",
        "espacos": 1,           // número >= 0 (ex.: 0, 0.5, 1) — RULES_SPEC §7
        "categoria": "geral",
        "observacao": ""
      }
    ],
    "nota": ""                  // observações livres de carga
  },

  // Condições/estados aplicados ao personagem (textos livres)
  "condicoes": [
    { "id": "uuid", "nome": "Condição Exemplo", "descricao": "", "duracao": null }
  ],

  // Notas gerais do jogador (PT-BR, texto livre)
  "notas": ""
}
```

**Valores derivados** (`passo`, `g`, `limitePePorTurno`, `max`, `espacosMax`, DT) são recalculados pelo motor a partir dos campos de entrada; são persistidos para exibição offline, mas a importação **recalcula e confere** (divergência → usa o valor do motor).

**Campos de Patente/Prestígio/categoria** (Fase 1, exibição livre): opcionais e sem validação de limite — ver `RULES_SPEC.md` §14.

## 5. Registro/adaptadores para futuras edições

```ts
// src/lib/edicoes/registro.ts (ilustrativo)
export interface Edicao {
  id: string;                    // ex.: "op-1e"
  nome: string;                  // ex.: "Base da 1ª edição"
  progressao: { calcular(nex: number): { passo: number; g: number; limitePePorTurno: number } };
  teste: { rolar(atributo: number, rng?: Rng): number };
  vitais: { calcular(params: ParamsVitais): VitaisCalculados };
  // …demais funções puras do contrato (RULES_SPEC §12)
  pericias: PericiaDef[];        // tabela da edição
}

const registro = new Map<string, Edicao>();
export function registrarEdicao(edicao: Edicao) { registro.set(edicao.id, edicao); }
export function resolverEdicao(edicaoId: string): Edicao { /* erro PT-BR se ausente */ }

// src/lib/edicoes/op-1e/index.ts
registrarEdicao({ id: "op-1e", /* liga src/lib/regras + src/lib/dados */ });
```

Regras do padrão:

1. A UI chama `resolverEdicao(ficha.edicaoId)` **uma vez** e usa só o adaptador — nunca `if (edicaoId === …)` espalhado.
2. Nova edição = novo diretório + `registrarEdicao`; **nunca** altera o comportamento do `op-1e`.
3. Testes garantem que o registro resolve `"op-1e"` e que edições ausentes geram erro em PT-BR.
4. A importação de JSON rejeita `edicaoId` não registrado (Zod + registro).

## 6. Persistência — Fase 1 (Dexie.js) vs. Fase 2 (Supabase)

### 6.1 Fase 1 — local (offline-first)

- Banco **IndexedDB** via **Dexie.js** (`src/lib/db/indice.ts`), tabelas mínimas:
  - `fichas` — documentos da ficha (schema Zod validado antes de gravar).
  - `homebrew` — pacotes JSON importados pelo usuário (Compêndio/Homebrew).
  - `preferencias` — cor de destaque e ajustes locais.
- **Exportação:** botão "Exportar JSON" gera o documento da ficha (ou pacote homebrew) conforme §4, arquivo `.json` baixado pelo navegador.
- **Importação:** aceita apenas arquivos JSON validados por Zod; `versaoSchema` desconhecido ou `edicaoId` não registrado → erro em PT-BR; importação não sobrescreve silenciosamente (cria novo `id` ou pede confirmação).
- **Nenhum dado sai do dispositivo na Fase 1.**

### 6.2 Fase 2 — Supabase (gratuito, multiusuário)

- **Auth:** e-mail/senha (e provedores gratuitos configuráveis) via `@supabase/ssr`:
  - `src/lib/supabase/client.ts` → `createBrowserClient` (componentes).
  - `src/lib/supabase/server.ts` → `createServerClient` (Server Components, Server Actions, middleware de sessão).
- **Rascunho de tabelas** (`supabase/migrations/`):

```sql
-- Espelho público do perfil
create table public.perfis (
  id uuid primary key references auth.users(id) on delete cascade,
  nome_exibicao text,
  avatar_url text,
  criado_em timestamptz not null default now()
);

-- Fichas sincronizadas (payload validado por Zod na aplicação)
create table public.agentes (
  id uuid primary key default gen_random_uuid(),
  dono_id uuid not null references auth.users(id) on delete cascade,
  dados jsonb not null,                     -- documento completo da ficha (§4)
  versao_schema text not null default '1.0.0',
  edicao_id text not null default 'op-1e',
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

-- Campanhas/mesas e participação
create table public.campanhas (
  id uuid primary key default gen_random_uuid(),
  mestre_id uuid not null references auth.users(id) on delete cascade,
  nome text not null,
  criado_em timestamptz not null default now()
);

create table public.campanha_membros (
  campanha_id uuid not null references public.campanhas(id) on delete cascade,
  usuario_id uuid not null references auth.users(id) on delete cascade,
  papel text not null default 'jogador',    -- 'mestre' | 'jogador'
  primary key (campanha_id, usuario_id)
);

-- Vínculo ficha <-> campanha (quais agentes pertencem à mesa)
create table public.campanha_atribuicoes (
  campanha_id uuid not null references public.campanhas(id) on delete cascade,
  agente_id uuid not null references public.agentes(id) on delete cascade,
  primary key (campanha_id, agente_id)
);

alter table public.campanha_atribuicoes enable row level security;

-- Link público somente-leitura de ficha (compartilhamento)
create table public.compartilhamentos (
  id uuid primary key default gen_random_uuid(),
  agente_id uuid not null references public.agentes(id) on delete cascade,
  dono_id uuid not null references auth.users(id) on delete cascade,
  token text not null unique,               -- identificador do link
  criado_em timestamptz not null default now()
);

-- Pacotes Compêndio/Homebrew compartilhados (import/export JSON continua local)
create table public.homebrew_pacotes (
  id uuid primary key default gen_random_uuid(),
  dono_id uuid not null references auth.users(id) on delete cascade,
  dados jsonb not null,
  criado_em timestamptz not null default now()
);

-- Estado da sessão para Escudo do Mestre / OBS (Realtime, Fase 3)
create table public.sessoes_escudo (
  campanha_id uuid primary key references public.campanhas(id) on delete cascade,
  estado jsonb not null default '{}'::jsonb,  -- iniciativa, ameaças, rodada…
  atualizado_em timestamptz not null default now()
);
```

- **Políticas RLS (rascunho):**

```sql
alter table public.agentes enable row level security;

create policy "dono lê as próprias fichas" on public.agentes
  for select using (auth.uid() = dono_id);
create policy "dono insere as próprias fichas" on public.agentes
  for insert with check (auth.uid() = dono_id);
create policy "dono atualiza as próprias fichas" on public.agentes
  for update using (auth.uid() = dono_id);
create policy "dono remove as próprias fichas" on public.agentes
  for delete using (auth.uid() = dono_id);

-- Membros da campanha veem fichas compartilhadas com a mesa:
create policy "membro vê fichas da campanha" on public.agentes
  for select using (
    exists (
      select 1 from public.campanha_membros m
      where m.usuario_id = auth.uid()
        and exists (
          select 1 from public.campanha_atribuicoes a  -- vínculo ficha<->campanha (a definir)
          where a.agente_id = agentes.id and a.campanha_id = m.campanha_id
        )
    )
  );

-- compartilhamentos: acesso apenas ao dono (sem leitura aberta — impede enumerar tokens)
alter table public.compartilhamentos enable row level security;

create policy "dono lê os próprios compartilhamentos" on public.compartilhamentos
  for select using (auth.uid() = dono_id);
create policy "dono insere os próprios compartilhamentos" on public.compartilhamentos
  for insert with check (auth.uid() = dono_id);
create policy "dono remove os próprios compartilhamentos" on public.compartilhamentos
  for delete using (auth.uid() = dono_id);

-- Leitura pública somente-leitura NÃO vem de policy aberta: usa função RPC SECURITY DEFINER
-- que valida o token exato e retorna apenas a ficha correspondente (nada de enumerar tokens)
create or replace function public.obter_ficha_por_token(p_token text)
returns jsonb
language sql
security definer
set search_path = public
as $$
  select a.dados
  from public.compartilhamentos c
  join public.agentes a on a.id = c.agente_id
  where c.token = p_token
  limit 1;
$$;

revoke all on function public.obter_ficha_por_token(text) from public;
grant execute on function public.obter_ficha_por_token(text) to anon, authenticated;
```

  Políticas complementares: `perfis` (dono escreve; leitura mínima), `campanhas`/`campanha_membros` (só membros), `homebrew_pacotes` (dono), `sessoes_escudo` (membros da campanha leem/escrevem). **Padrão: negar tudo, liberar por policy explícita.**

- **Storage:** bucket `avatares` (público de leitura, escrita apenas do próprio usuário: `storage.objects` policy `bucket_id = 'avatares' and owner_id = (select auth.uid()::text)` — ou validação de pasta `(storage.foldername(name))[1] = (select auth.uid()::text)`), com limite de tamanho e tipos de imagem na aplicação.
- **Realtime (Fase 3):** `alter publication supabase_realtime add table public.sessoes_escudo;` — usado pelo Escudo do Mestre e pela janela `/portrait/[id]` (OBS) para atualizar iniciativa/ameaças ao vivo.
- **Env:** variáveis em `.env.example` (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_APP_URL`). Sem valores reais no repositório.

### 6.3 Mesclagem local ↔ nuvem (última escrita vence + lápides)

- A comparação usa o `atualizadoEm` que a **própria ficha** carrega (não o `atualizado_em` da tabela, reescrito pelo gatilho a cada `upsert`). Regras puras e testadas em `src/lib/supabase/mesclagem.ts`; o ciclo completo fica em `src/lib/supabase/sincronizacao.ts`.
- Só no local → sobe; só na nuvem → desce; nos dois → o `atualizadoEm` mais novo vence. Nuvem vazia ou ilegível **nunca** apaga ficha local.
- **Exclusão (`excluirFicha`):** além de apagar do Dexie, grava uma **lápide** em `preferencias` (`kris:lapide:<id>`, ver `src/lib/db/lapides.ts`). A próxima sincronização remove a linha de `public.agentes` e a ficha não é baixada de volta — sem isso, a cópia da nuvem ressuscitava a ficha a cada recarregamento.
- Lápide é **superada** se a ficha foi editada em outro aparelho depois da exclusão (aí ela volta a viver) e é descartada depois de `DIAS_RETENCAO_LAPIDE` (180 dias) contados da remoção na nuvem; lápides pendentes (nunca aplicadas) ficam para sempre.
- Lápides ficam no navegador: um aparelho que ainda tenha a ficha desatualizada pode reenviá-la, e o próximo ciclo da lápide remove de novo. Para exclusão definitiva em várias máquinas seria preciso uma tabela de lápides no servidor (fora do escopo atual, sem migração).

## 7. Tokens CSS — tema escuro e cor de destaque

`src/app/globals.css` define tokens semânticos (padrão shadcn/ui adaptado ao PT-BR). O projeto usa **Tailwind CSS v4** (padrão atual do `create-next-app`): **não existe `tailwind.config.ts`** — o mapeamento dos tokens de `:root` para os utilitários Tailwind é feito via **`@theme inline`** em `src/app/globals.css`:

```css
:root {
  /* Superfícies e texto (tema escuro é o padrão) */
  --background: 222 20% 5%;        /* fundo principal */
  --foreground: 0 0% 95%;          /* texto principal */
  --muted: 222 15% 12%;            /* superfície suave */
  --muted-foreground: 0 0% 65%;    /* texto secundário */
  --border: 222 15% 18%;           /* bordas */
  --card: 222 18% 8%;              /* cartões */
  --ring: 0 0% 80%;                /* foco */

  /* Cor de destaque — PERSONALIZÁVEL PELO USUÁRIO (padrão) */
  --accent: 168 70% 45%;
  --accent-foreground: 222 20% 5%;

  /* Estados vitais (cores sutis) */
  --vital-pv: 0 70% 55%;           /* PV */
  --vital-pe: 210 80% 55%;         /* PE */
  --vital-sanidade: 270 50% 60%;   /* Sanidade */

  /* Categorias / elementos de rituais (ajustáveis) */
  --elemento-morte: 0 0% 70%;
  --elemento-conhecimento: 210 60% 60%;
  --elemento-sangue: 0 65% 50%;
  --elemento-medo: 280 40% 60%;
  --elemento-generico: 168 30% 55%;
  --elemento-energia: 185 85% 55%;

  /* Estado de sobrecarga do inventário */
  --estado-sobrecarga: 30 90% 55%;   /* alerta âmbar sutil */
}
```

Regras de uso:

1. Componentes usam **somente** tokens (`bg-background`, `text-accent`, `border-border`, `bg-vital-pv`… via `hsl(var(--…))` no Tailwind). **Proibido hardcodar cores de destaque.**
2. **Personalização:** o usuário escolhe uma cor em `/` ou na ficha; `temaStore` (Zustand) persiste em `preferencias` (Dexie) e aplica em runtime:

```ts
document.documentElement.style.setProperty('--accent', corHsl);
// ex.: "168 70% 45%" — valor HSL sem "hsl()", mesma notação dos tokens
```

3. Ajustes de contraste automático (texto sobre `--accent`) são responsabilidade do seletor de tema.
4. Tema claro = evolução futura opcional: bastará redeclarar os mesmos tokens em `@media (prefers-color-scheme: light)` / classe `.claro` — nenhum componente deve precisar mudar.
5. Cores de estado vital e elemento são **sutis** (uso em indicadores, barras e ícones), nunca em fundos inteiros que prejudiquem a leitura durante a sessão.

## 8. Fluxo de dados resumido

```
UI (src/app, src/components)
  → valida com Zod (src/schemas)
  → estado em Zustand (src/store)
  → cálculos apenas via motor (src/lib/regras, resolvido por src/lib/edicoes)
  → persistência: Dexie (Fase 1) | Supabase (Fase 2)
  → portabilidade: exportar/importar JSON (validado na borda)
```
