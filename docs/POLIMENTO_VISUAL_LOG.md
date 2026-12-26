# Polimento visual e sistema de movimento — K.R.I.S

Sessão de refinamento autônomo (design engineering) sobre a base existente.
Escopo: alinhamento, espaçamento, tipografia, contraste e **um único sistema de
animação** para o app inteiro. Nenhuma dependência nova, nenhum contrato de
domínio alterado.

- Branch: `arena/348bc71e-k-r-i-s`
- Validação: `npm run lint` (tsc) · `npm test` (vitest) · `npm run build`

---

## 1. Referências estudadas (Fase 1)

| Fonte | O que foi aproveitado |
| --- | --- |
| **Emil Kowalski — skill `animate` / `review-animations`** (`github.com/emilkowalski/skills`) | Curvas fortes de UI (`cubic-bezier(.23,1,.32,1)` para entrada/saída, `(.77,0,.175,1)` para movimento em tela, `(.32,.72,0,1)` para gaveta), proibição de `ease-in`, `scale(0)` nunca (mínimo `.96–.97`), `transform-origin` no gatilho para popovers e **centro** para modais, durações: press 100–160 ms · tooltip 125–200 ms · dropdown 150–250 ms · modal/gaveta 200–500 ms, sempre `< 300 ms` em UI. |
| **Vercel / Linear (disciplina de dark UI)** | Bordas semitransparentes em vez de sombras pesadas, um único acento por tema, indicador ativo de aba por `scaleX` a partir da esquerda, feedback de clique seco (press), nada de gradiente animado em conteúdo. |
| **Rauno Freiberg / Web Interface Guidelines** | `tabular-nums` em todo número comparável, alinhamento óptico de ícone+texto (`gap` fixo + `shrink-0`), raios concêntricos (interno ≤ externo), interações que aumentam contraste em vez de mover layout, alvo de toque ≥ 44 px. |
| **Recursos CSS 2025/2026** | `linear()` como curva de mola sutil (com fallback `cubic-bezier(.23,1,.32,1)` em navegadores sem suporte), `grid-template-rows: 0fr → 1fr` para acordeões, `@media (prefers-reduced-motion: reduce)` completo, `transform-origin` via custom property. View Transitions **não** foram usadas: o ganho é pequeno para telas de ficha e o risco com `position: fixed`/impressão não compensa. |

> Limitação registrada: a auditoria visual foi feita com Playwright/Chromium no
> ambiente local. Áreas que dependem de sessão autenticada (campanhas, escudo,
> ficha real) foram verificadas via prévias locais e inspeção de código — a
> conferência final em produção continua sendo manual.

---

## 2. Auditoria inicial (Fase 0)

### Rotas

| Rota | Arquivo | Status |
| --- | --- | --- |
| `/` (Home) | `src/app/page.tsx` | [x] refinado e verificado |
| `/agentes` | `src/app/agentes/page.tsx` | [x] refinado e verificado |
| `/agentes/novo` (wizard) | `src/app/agentes/novo/page.tsx` + `src/components/wizard/*` | [x] tokens de movimento |
| `/agentes/[id]` (ficha) | `src/app/agentes/[id]/page.tsx` | [x] tokens + micro-interações |
| `/campanhas` | `src/app/campanhas/page.tsx` | [x] tokens de movimento |
| `/homebrew` | `src/app/homebrew/page.tsx` | [x] tokens de movimento |
| `/escudo/[campanhaId]` | `src/app/escudo/[campanhaId]/page.tsx` | [x] tokens de movimento |
| `/compartilhado/[token]` | `src/app/compartilhado/[token]/page.tsx` | [x] tokens de movimento + print |
| `/portrait/[id]` | `src/app/portrait/[id]/page.tsx` | [x] tokens de movimento (sem tocar em OBS) |
| `/login` `/cadastro` `/recuperar-senha` `/redefinir-senha` | `src/app/*/page.tsx` + `src/components/auth/*` | [x] verificado em 1440/1280/390 |
| `not-found` / `error` | `src/app/not-found.tsx`, `src/app/error.tsx` | [x] tokens de movimento |

### Componentes

| Grupo | Arquivos | Status |
| --- | --- | --- |
| Primitivos | `ui/controles.tsx`, `ui/ModalConfirmacao.tsx` | [x] |
| Layout | `layout/ShellApp.tsx`, `layout/BotaoConta.tsx`, `layout/LogoKris.tsx` | [x] |
| Tema | `tema/SeletorTema.tsx`, `tema/EmblemaElemento.tsx` | [x] |
| Rolagem | `roll/RollDrawer.tsx` | [x] |
| Ficha | `CabecalhoFicha`, `BarraVital`, `AbaPericias`, `AbaCombate`, `AbaInventario`, `AbaHabilidades`, `AbaNotasCondicoes`, `PainelAtributosProgressao`, `MandalaAtributos`, `MenuOpcoesFicha`, modais da ficha | [x] |
| Campanhas | `PainelAgentesCampanha`, `PainelConvites`, `PainelMembrosCampanha` | [x] |
| Escudo | `PainelIniciativa`, `PainelAgentesEscudo`, `PainelAmeacasEscudo`, `RoladorSessao`, `FeedRolagens`, `FormularioAmeaca` | [x] |
| Wizard | `StepperWizard`, etapas 01–04, `CartaoDerivados`, palco de Origem/Classe | [x] |
| Portrait | `VisualizacaoPortrait`, `BarraControlesPortrait` | [x] |

### Achados (antes → depois)

| # | Achado | Onde | Correção |
| --- | --- | --- | --- |
| 1 | `transition-all` no botão base | `ui/controles.tsx` | lista explícita `transform, background-color, border-color, color, box-shadow, opacity` |
| 2 | `transition-all` na barra de carga | `AbaInventario.tsx` | passou a usar `.vital-barra-fill` |
| 3 | 53 usos de `transition-colors` (transição de propriedades não declaradas, incluindo `text-decoration`) | 32 arquivos | utilitário `.transicao-ui` com lista explícita e token de duração |
| 4 | Entradas de tela em **560 ms** | `.anim-entrada`, `.anim-stagger` | `--dur-modal` (240 ms); stagger 55 ms → 28 ms com teto de 140 ms |
| 5 | `modal-entrada` 260 ms com curva solta | `globals.css` | `--dur-modal` + `--ease-out-clean`, `scale(.97) translateY(4px)` |
| 6 | Acordeões em 320 ms `ease` | `.acordeao` | 240 ms `--ease-out-clean`, com `opacity` acompanhando o `grid-template-rows` |
| 7 | Gaveta com `duration-300 ease-out` | `RollDrawer.tsx` | `--dur-drawer` + `--ease-drawer`, overlay com a mesma curva |
| 8 | Zoom de retrato em **500 ms** e sem guarda de `reduced-motion` | `app/agentes/page.tsx` | `.media-zoom` (320 ms, só com ponteiro fino, desligado em reduced-motion) |
| 9 | `fx-morrendo` piscando a 900 ms `ease-in-out` | `globals.css` | 1.5 s com `--ease-in-out-clean`; `fx-machucado` 2.4 s |
| 10 | Popovers abrindo a partir do centro | `SeletorTema`, menu mobile | `.anim-popover-in` + `transform-origin` no gatilho |
| 11 | Ícone de tema (32 px) e logo (36 px) abaixo do alvo mínimo | `ShellApp`, `SeletorTema`, `BotaoConta` | `min-h-11 min-w-11` no mobile (`sm:` volta ao compacto) |
| 12 | Links de auth com 18 px de altura | `FormularioAutenticacao`, `login` | `inline-flex min-h-11` |
| 13 | Erro de auth com `red-500` fixo (fora do tema) | `FormularioAutenticacao` | tokens `vital-pv` |
| 14 | Cartão de login com hover de “card interativo” | 4 páginas de auth | virou `anim-entrada` |
| 15 | Modal de confirmação em `z-50` (empatava com a gaveta) | `ModalConfirmacao` | `z-[120]` + `print:hidden` + backdrop fade |
| 16 | `animate-pulse` no ponto de status | `MenuOpcoesFicha` | mantido (é indicador de “ocupado”), agora contido por `reduced-motion` |
| 17 | Número de PV mudava sem feedback | `BarraVital` | `.anim-valor-pop` a cada mudança (nunca no primeiro render) |
| 18 | Botões `« ‹ › »` com 36–40 px | `BarraVital` | 44 px no mobile |

---

## 3. Sistema de movimento implementado (Fase 2)

### Tokens (`src/app/globals.css` — `:root`)

```css
--dur-rapida: 140ms;   /* hover, foco, cor, press */
--dur-base: 190ms;     /* entradas curtas, chevrons, acordeão pequeno */
--dur-modal: 240ms;    /* modal, popover, card, acordeão */
--dur-drawer: 280ms;   /* gaveta e overlay */

--ease-out-clean: cubic-bezier(.23, 1, .32, 1);   /* entrar/sair */
--ease-in-out-clean: cubic-bezier(.77, 0, .175, 1); /* mover em tela */
--ease-drawer: cubic-bezier(.32, .72, 0, 1);        /* gaveta */
--ease-spring-sutil: linear(0, .46 16%, .82 30%, 1.02 44%, 1.05 54%, 1.01 68%, 1); /* mola curta */
```

### Onde cada tipo entrou

| Tipo | Onde |
| --- | --- |
| Press tátil (`scale(.97)`) | `.btn-tatil` (botões primários, links de ação, d20 de perícia) e `active:scale-[.98]` no botão base |
| Hover de superfície | `.card-interativo`, `.transicao-ui`, `.media-zoom`, `.dado-icone` |
| Entrada de card/lista | `.anim-entrada`, `.anim-stagger` (teto de 140 ms) |
| Modal / backdrop / popover | `.anim-modal-in` / `.anim-backdrop-in` / `.anim-popover-in` |
| Acordeão | `.acordeao` (`0fr → 1fr` + `opacity`) e os painéis `grid-rows` das abas |
| Gaveta | `RollDrawer` com `--ease-drawer` |
| Feedback numérico | `.anim-valor-pop` (`BarraVital`) |
| Confirmação | `.anim-check` (check do tema ativo) |
| Rolagem de dado | `.dado-rolando` (520 ms, mola sutil) |
| Estado vital | `.fx-machucado`, `.fx-morrendo`, `.fx-enlouquecendo` — agora lentos e sem “pisca” |

### Higiene

- Nenhum `transition: all` / `transition-all` restante no `src/`.
- Nenhum `ease-in` em UI.
- `@media (prefers-reduced-motion: reduce)` desliga todas as animações nomeadas,
  zera o deslocamento de entrada, remove o brilho do `.btn-tatil` e as
  transições de layout — sobra só cor/opacidade instantânea.
- `@media print` continua com `animation/transition/transform: none` e A4 branco;
  `.anim-*` não esconde conteúdo porque nenhuma animação usa `opacity: 0` no
  estado final (todas terminam em `1`).
- Blocos com `animation-fill-mode: both` só existem em elementos folha
  (modal, backdrop, popover, check) — nunca em ancestrais de `position: fixed`.

---

## 4. Verificação (Fase 7)

| Verificação | Resultado |
| --- | --- |
| `npm run lint` (tsc) | sem erros |
| `npm test` | 48 arquivos / 712 testes |
| `npm run build` | compilado |
| Overflow horizontal em 1440×900, 1280×720 e 390×844 | 0 px em todas as rotas acessíveis |
| Alvos de toque < 40 px no mobile | apenas links de texto internos do rodapé; ações principais em 44 px |
| 6 temas aplicados | `--accent` trocando sem flicker, sem erro de console |
| `prefers-reduced-motion: reduce` | `animation-name: none`, `animation-duration: 0s` |
| `@media print` | cabeçalho oculto, texto em `#111827` sobre branco |
| Console | zero erros nas rotas verificadas |

Itens que dependem de conferência manual no navegador real: transparência do
`/portrait/[id]?obs=true` dentro do OBS, impressão física/PDF da ficha e o
comportamento de foco nos modais dentro de iframes de OBS Studio.
