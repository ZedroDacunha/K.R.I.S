# RULES_SPEC.md — Especificação de regras: base da 1ª edição (`op-1e`)

> Documento técnico **normativo**. Qualquer implementação em `src/lib/regras/` deve corresponder exatamente a este documento; divergência entre código, testes e este arquivo é bug (atualizar os três no mesmo PR).
>
> Aviso: projeto de fã **não oficial**, gratuito e sem monetização, com material gerado/assistido por IA. Este documento contém **apenas matemática parametrizada e nomes estruturais** — nenhum texto do livro de regras.

## 1. Identificação e versionamento

| Campo | Valor na Fase 1 |
| --- | --- |
| `versaoSchema` | `"1.0.0"` (versão do formato JSON da ficha) |
| `edicaoId` | `"op-1e"` (base da 1ª edição) |

- O schema e o motor nascem **versionados e multi-edição**: todas as funções de cálculo resolvem pelo `edicaoId` via registro/adaptador (ver `docs/ARCHITECTURE.md`, §5).
- Mudanças **aditivas** no JSON incrementam o dígito menor de `versaoSchema`; mudanças **incompatíveis** incrementam o dígito maior e exigem migração documentada.
- Regras opcionais/suplementos ficam fora desta especificação (ver §15).

## 2. Escopo desta especificação

**Incluído (base da 1ª edição):**

- Criação de atributos; rolagem de teste; graus de treinamento; progressão de NEX; limite de PE por turno; Defesa; DT de Rituais; deslocamento; carga máxima e sobrecarga; PV/PE/Sanidade iniciais por Classe; perícias iniciais por Classe; regra de Transcender; Sanidade, Dano Mental e Insanidade; Afinidade em NEX 50%; overrides manuais; tabela das 28 perícias; criação, gestão e conjuração de Rituais (cap. 5).

**Livre e editável (sem bloqueio automático na Fase 1):**

- **Patente**, **Prestígio** e **limites de itens por categoria**: a Fase 1 apenas **exibe e organiza visualmente** esses valores (campos editáveis pelo usuário). Nenhum cálculo bloqueia, avisa ou valida por esses limites.

## 3. Atributos

Os 5 atributos e suas chaves:

| Chave | Nome exibido |
| --- | --- |
| `agi` | Agilidade |
| `for` | Força |
| `int` | Intelecto |
| `pre` | Presença |
| `vig` | Vigor |

Regras de criação:

1. Todos os atributos começam em **`1`**.
2. O jogador distribui **`4`** pontos entre os atributos.
3. **Máximo inicial: `3`** por atributo — validação que se aplica **apenas na criação**. O `G` (§5) governa **PV, PE e Sanidade**, não atributos: aumentos de atributos após a criação (por NEX, poderes ou homebrew) ficam **livres para edição na ficha** e **fora** desta validação inicial.
4. É permitido **reduzir um atributo de `1` para `0`** para ganhar **`+1`** ponto extra. Cada atributo pode sofrer essa redução **no máximo uma vez** (só existe um ponto a tirar), e cada redução concede exatamente `+1` ponto.
5. Na criação, cada atributo deve ser um **inteiro no intervalo `[0, 3]`** e a soma deve ser **`soma(atributos) === 9`**. A redução de `1` para `0` remove 1 ponto do total e devolve 1 ponto à reserva — **efeito líquido zero na soma** (base 5 + 4 pontos distribuídos = 9). Ex.: `[3, 3, 2, 1, 0]` soma `9`, e `[3, 2, 2, 1, 1]` também soma `9`.

## 4. Rolagem de teste

### 4.1 Rolagem de dados por atributo

- Se `atributo >= 1`: rola **`N` dados `d20`** (onde `N` = valor do atributo) e mantém o **maior** — notação `Nd20kh1`.
  - Ex.: atributo `3` → `3d20kh1`.
- Se `atributo === 0`: rola **`2d20`** e mantém o **menor** — notação `2d20kl1`.

### 4.2 Grau de treinamento

| Grau | Bônus | Requisito de NEX |
| --- | --- | --- |
| Destreinado | `+0` | nenhum |
| Treinado | `+5` | nenhum |
| Veterano | `+10` | liberado a partir de **NEX `35%`** |
| Expert | `+15` | liberado a partir de **NEX `70%`** |

- Um grau acima do liberado para o NEX atual é **inválido**: a UI deve impedir a seleção e o motor deve rejeitar o cálculo (erro em PT-BR).
- O resultado final do teste é:

```
resultado = rolagem (§4.1) + bônusDoGrau + bônusExtras
```

`bônusExtras` soma bônus livres do usuário (itens, condições, poderes), sem teto definido por esta especificação.

### 4.3 PRNG

- Rolagens usam **PRNG criptográfico**: `crypto.getRandomValues` (Web Crypto).
- A implementação de sorteio uniforme deve evitar viés de módulo (rejection sampling).
- A função de RNG deve ser **injetável** como parâmetro para permitir testes determinísticos.

### 4.4 Parser de expressões de dano/crítico

As expressões de dano e crítico (ex.: `2d6+4`) seguem esta gramática:

- Uma expressão é uma soma de **termos** separados por `+` ou `-` (primeiro termo opcionalmente precedido de `-`).
- Cada termo é um **inteiro** (ex.: `4`) ou um **lançamento** na forma `NdF` (ex.: `2d6`, `1d20`), com `N >= 1` e `F >= 2`.
- Espaços em branco são ignorados entre termos.
- Limites de segurança: `N <= 100` por termo, `F <= 1000` por termo, no máximo `20` termos.
- **Multiplicador crítico:** multiplica **apenas a quantidade de dados `N`** de cada termo `NdF` — **nunca** termos numéricos fixos. Ex.: `2d6+4` com multiplicador `2` → `4d6+4`; com `3` → `6d6+4` (o `+4` permanece `+4`). Os limites de segurança são reavaliados sobre o **total resultante** após a multiplicação; exceder qualquer limite → erro claro em PT-BR.
- Expressão inválida → erro em PT-BR (ex.: `Expressão inválida: "2x6"`). A UI nunca quebra por expressão malformada.
- Exemplos válidos: `2d6+4`, `1d8-1`, `3d6+1d4+2`, `d6+2` (equivale a `1d6+2`).

### 4.5 Teste de ataque, dano e crítico

- **Perícia do teste:** Luta em armas corpo a corpo; Pontaria em armas à distância (arremesso, disparo e fogo). Ataques antigos sem `tipoAtaque` inferem pelo alcance textual (contém "corpo a corpo" → Luta; demais → Pontaria; vazio → Luta).
- **Total do teste:** `d20 mantido + bônus de grau + bônus extras`. Os extras somam o bônus digitado na perícia, acessórios (tabela 3.8), penalidades de carga/proteção e de kit (quando não ignoradas nas regras opcionais) e o `bonusAtaque` das modificações da arma (ex.: Certeira).
- **Acerto:** total `>=` Defesa do alvo. Sem Defesa informada, a rolagem mostra só o total. A comparação não altera o JSON da ficha.
- **Dano:** `dano da arma + Força` em corpo a corpo e arremesso; disparo e fogo usam somente o dano da arma. A Força é somada na hora de rolar/exibir; o campo `ataque.dano` continua guardando o dano da arma.
- **Crítico:** margem de ameaça = `margemCritico` quando presente; senão o primeiro número de `critico` (ex.: `19-20` → 19); senão 20. A ameaça ocorre quando o d20 **mantido** no teste de ataque é `>=` margem. O multiplicador multiplica apenas os dados (`NdF`), nunca bônus fixos.
- **Tipos de dano:** Balístico, Corte, Eletricidade, Fogo, Frio, Impacto, Mental, Paranormal, Perfuração e Químico. O tipo é informativo na arma; Dano Mental é aplicado pelo modal de Sanidade (§9.1), nunca convertido automaticamente a partir do tipo do ataque.

## 5. Progressão de NEX

### 5.1 Passos de NEX

A sequência de passos é: **`5%, 10%, 15%, …, 95%`** (incrementos de `5`) **mais o passo final `99%`**.

Define-se:

- **`passo`**: índice **1-based** do passo na sequência ordenada — `5%` = passo 1, `10%` = passo 2, …, `95%` = passo 19, **`99%` = passo 20**.
- **`G`** (quantidade de aumentos **após** `5%`):
  - Para NEX de `5` a `95`: **`G = (NEX / 5) - 1`**.
  - **Caso de borda `NEX === 99%`: `G = 19` e `passo = 20`** (tratar explicitamente; `99/5` não é inteiro, nunca usar a fórmula nesse caso).
- **`limitePePorTurno`** (limite de PE por turno):
  - Para NEX de `5` a `95`: **`floor(NEX / 5)`**.
  - Para **`NEX === 99%`: `20`**.

Observação de consistência: para NEX de `5` a `95`, `limitePePorTurno = passo = G + 1`; em `99%`, `G = 19` e `limitePePorTurno = 20`.

### 5.2 Tabela completa

| NEX | passo | G | limitePePorTurno |
| --- | --- | --- | --- |
| 5% | 1 | 0 | 1 |
| 10% | 2 | 1 | 2 |
| 15% | 3 | 2 | 3 |
| 20% | 4 | 3 | 4 |
| 25% | 5 | 4 | 5 |
| 30% | 6 | 5 | 6 |
| 35% | 7 | 6 | 7 |
| 40% | 8 | 7 | 8 |
| 45% | 9 | 8 | 9 |
| 50% | 10 | 9 | 10 |
| 55% | 11 | 10 | 11 |
| 60% | 12 | 11 | 12 |
| 65% | 13 | 12 | 13 |
| 70% | 14 | 13 | 14 |
| 75% | 15 | 14 | 15 |
| 80% | 16 | 15 | 16 |
| 85% | 17 | 16 | 17 |
| 90% | 18 | 17 | 18 |
| 95% | 19 | 18 | 19 |
| **99%** | **20** | **19** | **20** |

Validações de fronteira do motor: NEX fora da lista → erro em PT-BR. Exemplos exigidos pelos testes: `1` no 5%, `7` no 35%, `10` no 50%, `20` no 99%.

## 6. Defesa, DT de Rituais e deslocamento

- **Defesa:** `10 + agi + modificadores.defesa` (objeto `modificadores` documentado na §10; padrão `0`).
- **DT de Rituais:** `10 + limitePePorTurno + pre + modificadores.dtRitual` (padrão `0`).
- **Deslocamento padrão:** **`9` metros + `modificadores.deslocamento`** (padrão `0`) = **`6` quadrados** de 1,5 m. Editável como modificador, sem alterar o padrão da especificação.

## 7. Carga máxima e sobrecarga (Inventário)

- **Carga máxima:** `5 * for` espaços (+ `modificadores.cargaBonus`, padrão `0` — ver §10).
  - **Caso de borda `for === 0`: `2` espaços** (+ `modificadores.cargaBonus`).
- Estados de carga (calculados, exibidos como alerta visual):

| Estado | Condição | Comportamento Fase 1 |
| --- | --- | --- |
| Normal | `usado <= espacosMax` | sem alerta |
| **Sobrecarga** | `espacosMax < usado <= 2 * espacosMax` | alerta visual; **não trava** a adição de itens |
| Excedido | `usado > 2 * espacosMax` | alerta visual mais forte; **não trava** a adição de itens (Fase 1 é organização livre) |

- `espacosMax` é o valor base já somado com `cargaBonus` (`5 * for + cargaBonus`, ou `2 + cargaBonus` na borda `for === 0`); a sobrecarga **não** aumenta o teto exibido.
- Cada item ocupa `espacos` (**número `>= 0`**, padrão `1`): aceita `0` (item sem peso), `0.5` (item leve) e inteiros. `usado = soma(espacos dos itens)`. Como `espacos` aceita valores fracionários, `usado` é um número de ponto flutuante: **antes de comparar com `espacosMax`, arredondar `usado` a 2 casas decimais** (precisão fixa documentada no motor) para evitar erros de precisão (ex.: `0.1 + 0.2`).

## 8. Classes — PV, PE, Sanidade e perícias iniciais

`G` conforme §5. Fórmulas (valores máximos iniciais calculados):

| Classe | PV | PE | Sanidade |
| --- | --- | --- | --- |
| **Combatente** | `(20 + vig) + G * (4 + vig)` | `(2 + pre) + G * (2 + pre)` | `12 + G * 3` |
| **Especialista** | `(16 + vig) + G * (3 + vig)` | `(3 + pre) + G * (3 + pre)` | `16 + G * 4` |
| **Ocultista** | `(12 + vig) + G * (2 + vig)` | `(4 + pre) + G * (4 + pre)` | `20 + G * 5` |

### 8.1 Perícias iniciais por Classe (além das 2 perícias da Origem)

| Classe | Perícias iniciais |
| --- | --- |
| **Combatente** | (`luta` OU `pontaria`) + (`fortitude` OU `reflexos`) + **`(1 + int)`** à escolha |
| **Especialista** | **`(7 + int)`** à escolha |
| **Ocultista** | `ocultismo` + `vontade` + **`(3 + int)`** à escolha |

- A quantidade "à escolha" é o **número de perícias** que o jogador pode marcar como treinadas na criação; a escolha de **quais** é livre (respeitando `somenteTreinada`, §11).
- Sempre somam-se **2 perícias da Origem** a essas escolhas de classe.

## 9. Regra de Transcender

- A ficha mantém o array **`niveisTranscender`** (ex.: `[15, 30]`), contendo passos de NEX (§5.1) que o personagem escolheu transcender.
- **Para cada nível `n` em `niveisTranscender` com `n <= NEX atual`, subtrair uma única vez** o ganho de Sanidade daquele aumento, conforme a classe:
  - **Combatente: `-3`**
  - **Especialista: `-4`**
  - **Ocultista: `-5`**
- Níveis **acima** do NEX atual (`n > NEX`) estão **pendentes**: **nenhum** efeito na Sanidade até o NEX alcançá-los.
- Cálculo final:

```
sanidadeMax = max(0, (fórmula da classe §8) - Σ (penalidade da classe para cada n em niveisTranscender com n <= NEX))
```

- **Piso mínimo `0`:** se o resultado ficar negativo, vale `sanidadeMax = 0` — a Sanidade máxima **nunca** fica negativa.
- `niveisTranscender` deve conter apenas passos de **aumento de NEX (`>= 10`)** da lista (§5.1): o passo `5%` é a criação inicial, **não** um aumento, e é **excluído**. **Sem valores repetidos**; valores repetidos, `5` ou valores fora da lista → erro de validação Zod em PT-BR.

### 9.1 Sanidade, Dano Mental e Insanidade

- **Perturbado:** `sanMax > 0 && sanAtual * 2 < sanMax` (estritamente menos da metade). Não aplica penalidade automática; a interface apenas exibe o estado e o limiar. Os efeitos da Tabela 5.1 usam condições automáticas com escopo de cena ou missão; ver §9.3.
- **Dano Mental:** `max(0, floor(valor) - max(0, floor(Resistência Mental)))`. A SAN temporária é consumida antes da SAN atual. O valor atual nunca fica negativo.
- **Cura de Sanidade:** limitada ao máximo efetivo; cura de pelo menos 1 SAN encerra Enlouquecendo e a estabilização, mas nunca reverte Insano.
- **Enlouquecendo:** chegar a 0 SAN inicia o estado e o contador de rodadas da cena (0 a 3). Estabilizar encerra o estado, **não cura** e **não zera** o contador. Na terceira rodada sem estabilização, o personagem fica **Insano**.
- **Insano:** estado terminal para a mesa — personagem injogável, ficha entregue ao mestre. Alterações de SAN são bloqueadas. A UI oferece reversão apenas como correção de engano; com SAN 0, a reversão deixa o personagem estabilizado.
- **Persistência:** os estados usam condições automáticas em `ficha.condicoes` com ids `sistema-sanidade-*`, sem campo novo e sem migração SQL. Os motores de Ferimentos e Sanidade substituem apenas o próprio prefixo, preservando as condições livres e as do outro sistema.
- **HUD:** PV e SAN mostram, no próprio vital, três bolinhas do contador (Morrendo/Enlouquecendo) e o botão de cura/estabilização. Com **Insano**, o cabeçalho da SAN exibe “Insanidade (N) · opções” para abrir a Tabela 5.1 sem deslocar as barras. O dano é ajustado pelo jogador na barra, sem botões extras de combate no cabeçalho.
- **Efeitos de Insanidade:** a Tabela 5.1 é aplicada em um catálogo próprio (`src/lib/regras/insanidade.ts`) e em condições automáticas; ver §9.3.

### 9.2 Afinidade Paranormal

- Em NEX `50%` ou mais, a ficha pode gravar **um** elemento em `progressao.afinidadeElemento`: `conhecimento`, `energia`, `morte` ou `sangue`.
- O campo é **opcional** e retrocompatível com `versaoSchema: "1.0.0"`; ausente = escolha ainda não feita.
- A escolha é **permanente**: o motor rejeita troca e a UI desabilita o retorno do NEX para abaixo de `50%`.
- Efeitos implementados: rituais do elemento escolhido são marcados como **sem componentes ritualísticos**; no catálogo de poderes paranormais, a Afinidade libera a **segunda escolha** de um poder do mesmo elemento (ver §9.4).
- Não há catálogo de componentes ritualísticos; a ficha apenas marca os rituais que dispensam componentes.

### 9.3 Efeitos de Insanidade (Tabela 5.1 — `1d20`)

- O catálogo tem **20 efeitos narrativos** (`1` a `20`), sem penalidade numérica automática em perícias, Defesa ou atributos.
- Cada ocorrência ativa é uma condição comum, sem alterar `versaoSchema: "1.0.0"`:
  - `id`: `sistema-insanidade-efeito-NN-SEQ` (número com dois dígitos e sequência incremental);
  - `nome`: `Insanidade #N — Título curto`;
  - `duracao`: `"Fim da cena"` ou `"Fim da missão"`.
- Um personagem pode acumular **N efeitos** simultaneamente, inclusive repetições do mesmo número em ocorrências diferentes.
- **Perturbado:** ao entrar no estado por dano, o app sorteia um efeito e o adiciona com escopo de **cena**.
- **Enlouquecendo/Insano:** todos os efeitos de cena são promovidos para **missão**; os que já eram de missão permanecem.
- **Nova cena:** remove apenas efeitos de cena, preservando os de missão; se o personagem continua **Perturbado**, um novo efeito de cena é sorteado. **Encerrar missão:** remove todos os efeitos de insanidade.
- **Sorteio `1d20`:** usa `rng` injetável; por padrão não repete número já ativo. Com os 20 ativos, retorna esgotado sem loop e a UI oferece “Permitir repetir”.
- As operações de adicionar, promover, alternar escopo, remover e encerrar **preservam** condições livres e condições reservadas de Ferimentos & Morte e Sanidade.

### 9.4 Poderes paranormais (Transcender)

- O catálogo tem **28 poderes**: 4 variantes de **Aprender Ritual**, 4 de **Resistir a um elemento** e 5 poderes de cada elemento (Conhecimento, Energia, Morte e Sangue).
- Cada variante já carrega o elemento na própria chave (`aprender_ritual_morte`, `resistir_sangue`). Assim "Morte 2" pode ser contado sem criar um campo novo na ficha.
- **Vaga:** cada ocorrência de **Transcender** na ficha — de Combatente, Especialista ou Ocultista — libera **um** poder paranormal. A UI mostra `Transcender usados/total`; adicionar sem vaga é bloqueado.
- **Persistência:** o poder é uma `Habilidade` comum com id `poder_par:<chave>` (segunda ocorrência `:2`…). Nenhum campo novo, nenhuma migração e `versaoSchema` continua `"1.0.0"`.
- **Pré-requisitos:** "Morte 2" exige **dois outros** poderes de Morte na ficha; o próprio poder não conta para o requisito. Aprender Ritual e Resistir contam como poderes do elemento da variante.
- **Repetição:** cada poder só pode ser escolhido uma vez, exceto **Aprender Ritual**, que é repetível pelo material. Com Afinidade no elemento do poder, uma **segunda escolha** é permitida e recebe a linha "Afinidade" do material; essa cópia também ocupa uma vaga de Transcender e não pode ser repetida uma terceira vez.
- **Bônus:** os efeitos numéricos (Defesa, PE, resistência, cura etc.) permanecem descritos no poder e são aplicados pelo jogador na ficha. O motor não altera atributos ou vitais automaticamente, como nas demais habilidades.
- **UI:** a aba **Paranormais** do catálogo lista os 28 poderes, com elemento, pré-requisito e benefício de Afinidade; o cartão da habilidade recebe as badges `Paranormal`, elemento e `Afinidade`.

### 9.5 Rituais (capítulo 5)

> Motor puro em `src/lib/regras/rituais.ts`, dados em `src/lib/dados/rituais.ts`. O catálogo estruturado em `src/lib/dados/catalogoRituais/` oferece **85 rituais prontos** (1º–4º círculo) apenas como ponto de partida editável; o usuário continua podendo criar rituais manuais/homebrew.

- **Catálogo pronto:** 85 entradas separadas por círculo (`circulo1.ts` 29, `circulo2.ts` 22, `circulo3.ts` 17, `circulo4.ts` 17), com `id` estável, nome, elemento, círculo e resumo. Descrição completa, parâmetros mecânicos, formas Discente/Verdadeira e símbolo são opcionais e preenchidos incrementalmente. Os 5 rituais de **Medo do 4º círculo** exigem trilha de Ocultista: Conduíte, Graduado, Lâmina Paranormal, Flagelador e Intuitivo. A conversão para a ficha grava `catalogoId`, usa o resumo enquanto a descrição não existe e nunca inventa parâmetros mecânicos; Medo sempre fica com `exigeComponentes: false`.
- **Símbolos:** `simbolo` aceita caminho público iniciado por `/` ou URL `https://`; esquemas perigosos (`javascript:`, `data:`, `http:`) são rejeitados. Sem arquivo, a UI usa o emblema do elemento e nunca mostra imagem quebrada.
- **Custo base por círculo:** 1º = **1 PE**, 2º = **3 PE**, 3º = **6 PE**, 4º = **10 PE**. Formas Discente/Verdadeira somam o custo extra declarado no ritual: `custoTotal = max(0, base + extra − reducaoPe)`.
- **Círculo máximo do Ocultista:** NEX 5–20 → 1º; 25–50 → 2º; 55–80 → 3º; 85–99 → 4º.
- **Limite de PE:** o custo total da conjuração não pode passar do limite de PE/turno da ficha.
- **Aprender Ritual:** o limite de rituais comprados com essa vaga é o **Intelecto**. Rituais de classe e de outras origens não entram nessa conta; fichas antigas sem `origemAprendizado` contam como “outros” e não são bloqueadas.
- **Formas:** apenas uma por conjuração. Discente/Verdadeira só podem ser usadas quando o ritual declara a variante; `circuloMinimo` e `exigeAfinidade` são pré-requisitos opcionais.
- **Componentes:** elementos comuns exigem componentes, mas a Afinidade correspondente os dispensa. **Medo** não usa componentes, não aceita Afinidade e não tem teste de resistência; só um **Marcado** pode conjurá-lo.
- **Concentração:** condição ruim = **15 + PE**; terrível = **20 + PE**; sofrer dano durante a execução perde o ritual automaticamente. A rolagem é de **Vontade** e entra no histórico.
- **Custo do Paranormal:** **20 + PE**, teste de **Ocultismo**. Falhar perde PE em Sanidade atual; falhar por **5 ou mais** perde também **1 de Sanidade permanente**. Em Medo, a perda permanente é **1/2/3** na forma básica/discente/verdadeira.
- **DT de área não percebida:** **20 + PE**.
- **Sustentação:** **1 PE por turno**, no máximo **um** ritual sustentado por ficha; manter/dissipar são ações explícitas na faixa de sustentação.
- **Sanidade permanente:** `ficha.vitais.sanidade.perdaPermanente` (default `0`) é subtraída do máximo calculado: `base − Transcender + Origem − perdaPermanente`, com piso `0`. O popover “Ajustar máximo” mostra a decomposição e permite editar/zerar a perda.
- **Retrocompatibilidade:** todos os campos novos do ritual são opcionais; `circulo` ausente lê como 1º círculo, `origemAprendizado` ausente lê como “outro” e `versaoSchema` continua `"1.0.0"`.

## 10. Overrides manuais (homebrew/poderes)

- **`sobrescreverMax`** (opcional, em **PV**, **PE** e **Sanidade**): quando presente e não `null`, **substitui** o máximo calculado. Efeito efetivo:

```
maxEfetivo = sobrescreverMax ?? maxCalculado
```

  - A UI exibe o valor calculado como referência e marca o campo como "sobrescrito".
  - `sobrescreverMax` aceita inteiro `>= 0`; `null`/ausente = sem override.
- **`temporario`** (em **PV**, **PE** e **Sanidade**): inteiro `>= 0`, padrão `0`. Valor temporário (dano ou bônus corrente) fica **separado** do máximo: **não** altera `max` nem `sobrescreverMax` — é apenas um campo adicional exibido ao lado do atual.
- **`modificadores`**: objeto de entrada **explícito** das fórmulas da §6 e da §7, com chaves `defesa`, `dtRitual`, `cargaBonus` e `deslocamento` — todas inteiros com padrão `0`:
  - `defesa` → Defesa = `10 + agi + modificadores.defesa` (§6);
  - `dtRitual` → DT = `10 + limitePePorTurno + pre + modificadores.dtRitual` (§6);
  - `cargaBonus` → carga máxima = `5 * for + modificadores.cargaBonus` (borda `for === 0`: `2 + modificadores.cargaBonus`) (§7);
  - `deslocamento` → deslocamento = `9 + modificadores.deslocamento` metros (§6).
- **`atributo` sobrescrevível em cada perícia**: cada perícia da ficha tem o atributo vinculado (tabela §11) e pode ser **sobrescrito** individualmente para outro atributo válido (ex.: uma perícia de origem usando `pre` em vez de `int`). A chave padrão da tabela permanece como documentação do vínculo canônico.

## 11. As 28 perícias (chaves PT-BR)

`somenteTreinada: true` = marcada com `*` (só pode ser usada se treinada; grau Destreinado inaplicável).

### Agilidade (7)

| Chave | Nome | `somenteTreinada` |
| --- | --- | --- |
| `acrobacia` | Acrobacia | `false` |
| `crime` | Crime | **`true`** |
| `furtividade` | Furtividade | `false` |
| `iniciativa` | Iniciativa | `false` |
| `pilotagem` | Pilotagem | **`true`** |
| `pontaria` | Pontaria | `false` |
| `reflexos` | Reflexos | `false` |

### Força (2)

| Chave | Nome | `somenteTreinada` |
| --- | --- | --- |
| `atletismo` | Atletismo | `false` |
| `luta` | Luta | `false` |

### Intelecto (9)

| Chave | Nome | `somenteTreinada` |
| --- | --- | --- |
| `atualidades` | Atualidades | `false` |
| `ciencias` | Ciências | **`true`** |
| `investigacao` | Investigação | `false` |
| `medicina` | Medicina | `false` |
| `ocultismo` | Ocultismo | **`true`** |
| `profissao` | Profissão | **`true`** |
| `sobrevivencia` | Sobrevivência | `false` |
| `tatica` | Tática | **`true`** |
| `tecnologia` | Tecnologia | **`true`** |

### Presença (9)

| Chave | Nome | `somenteTreinada` |
| --- | --- | --- |
| `adestramento` | Adestramento | **`true`** |
| `artes` | Artes | **`true`** |
| `diplomacia` | Diplomacia | `false` |
| `enganacao` | Enganação | `false` |
| `intimidacao` | Intimidação | `false` |
| `intuicao` | Intuição | `false` |
| `percepcao` | Percepção | `false` |
| `religiao` | Religião | **`true`** |
| `vontade` | Vontade | `false` |

### Vigor (1)

| Chave | Nome | `somenteTreinada` |
| --- | --- | --- |
| `fortitude` | Fortitude | `false` |

**Total: 28 perícias** (7 + 2 + 9 + 9 + 1). Grupos por atributo: Agilidade 7, Força 2, Intelecto 9, Presença 9, Vigor 1.

## 12. Motor de dados — contrato de implementação

- **Dados estáticos** (`src/lib/dados/`): tabela das 28 perícias (chave, nome, atributo padrão, `somenteTreinada`), atributos, classes, lista de passos de NEX (§5.1).
- **Funções puras** (`src/lib/regras/`), todas sem efeitos colaterais e com RNG injetável:

| Função (sugestão) | Responsabilidade | Referência |
| --- | --- | --- |
| `calcularProgressao(nex)` | `passo`, `G`, `limitePePorTurno` (borda 99% explícita) | §5 |
| `rolarTeste(atributo, rng)` | `Nd20kh1` ou `2d20kl1` | §4.1 |
| `calcularResultadoTeste(...)` | rolagem + grau + extras, validando grau×NEX | §4.2 |
| `calcularDefesa(...)`, `calcularDtRitual(...)` | fórmulas da §6 | §6 |
| `calcularCarga(for)` / `estadoCarga(...)` | carga e sobrecarga | §7 |
| `calcularVitais(classe, atributos, nex, niveisTranscender, overrides)` | PV/PE/Sanidade (§8 + §9 + §10) | §8–§10 |
| `periciasIniciais(classe, int)` | quantidades de escolha por classe | §8.1 |
| `parseExpressao(expr)` / `avaliarExpressao(expr, rng)` | dano/crítico | §4.4 |

- **Registro de edições** (`src/lib/edicoes/`): o adaptador da edição `op-1e` exporta as funções acima sob o `edicaoId`; o app resolve a edição uma única vez e usa só o adaptador (ver `docs/ARCHITECTURE.md` §5).
- **Validação de fronteiras** (todas com erro em PT-BR): NEX fora da lista; grau acima do NEX; `niveisTranscender` inválido; atributos fora da faixa; expressão malformada.

## 13. Exemplos de cálculo validados à mão

> **Observação de escopo:** os Exemplos A (`soma = 6`), B (`soma = 7`) e C (`soma = 7`) **validam apenas as fórmulas de vitais, derivados e progressão** — **não** a regra de criação de atributos `soma === 9` da §3. Nos testes unitários de **criação de atributos**, usar sempre casos com `soma === 9`.

### Exemplo A — Combatente NEX 5% (VIG 2, PRE 1, AGI 1, INT 1, FOR 1, sem Transcender)

- Progressão: passo `1`, **G = 0**, **limitePePorTurno = 1**
- **PV** = `(20 + 2) + 0 * (4 + 2)` = `22 + 0` = **`22`**
- **PE** = `(2 + 1) + 0 * (2 + 1)` = `3 + 0` = **`3`**
- **Sanidade** = `12 + 0 * 3` = `12`; `niveisTranscender = []` → **`12`**
- **Defesa** = `10 + 1` = **`11`**
- **DT de Rituais** = `10 + 1 + 1` = **`12`**
- **Deslocamento** = **`9` m (6 quadrados)**
- **Carga** = `5 * 1` = **`5` espaços**
- **Perícias**: 1 de (`luta`|`pontaria`) + 1 de (`fortitude`|`reflexos`) + `1 + 1` = 2 à escolha → **4 escolhas de classe** + 2 da Origem
- Graus liberados: Destreinado e Treinado apenas (NEX 5 < 35)

### Exemplo B — Especialista NEX 35% com 1 Transcender (INT 2, VIG 2, PRE 1, AGI 1, FOR 1; `niveisTranscender = [30]`)

- Progressão: passo `7`, **G = 6**, **limitePePorTurno = 7** (confere com a tabela: `floor(35/5) = 7`)
- **PV** = `(16 + 2) + 6 * (3 + 2)` = `18 + 30` = **`48`**
- **PE** = `(3 + 1) + 6 * (3 + 1)` = `4 + 24` = **`28`**
- **Sanidade** base = `16 + 6 * 4` = `40`; Transcender: `30 <= 35` → `-4` (Especialista) → **`36`**
- **Defesa** = `10 + 1` = **`11`**
- **DT de Rituais** = `10 + 7 + 1` = **`18`**
- **Carga** = `5 * 1` = **`5` espaços**
- **Perícias**: `7 + 2` = **9 escolhas** de classe + 2 da Origem
- Graus liberados: Veterano liberado (NEX 35 ≥ 35); Expert não (35 < 70)

### Exemplo C — Ocultista NEX 99% (VIG 1, PRE 3, INT 2, AGI 1, FOR 0; `niveisTranscender = [15, 30]`)

- Progressão (**borda**): **passo = 20**, **G = 19**, **limitePePorTurno = 20** (não usar `99/5`)
- **PV** = `(12 + 1) + 19 * (2 + 1)` = `13 + 57` = **`70`**
- **PE** = `(4 + 3) + 19 * (4 + 3)` = `7 + 133` = **`140`**
- **Sanidade** base = `20 + 19 * 5` = `115`; Transcender: `15 <= 99` → `-5` e `30 <= 99` → `-5` (Ocultista) → `115 - 10` = **`105`**
- **Defesa** = `10 + 1` = **`11`**
- **DT de Rituais** = `10 + 20 + 3` = **`43`**
- **Carga** = **`2` espaços** (borda `for === 0`)
- **Perícias**: `ocultismo` + `vontade` obrigatórias + `3 + 2` = 5 escolhas + 2 da Origem → **9 perícias treináveis**
- Graus liberados: Expert liberado (NEX 99 ≥ 70)

### Exemplo D — rolagens

- Atributo `3` → `3d20kh1`: sorteio `{20, 7, 14}` → mantém **`20`**. Com Treinado (`+5`) e bônus extra `+2` → resultado **`27`**.
- Atributo `0` → `2d20kl1`: sorteio `{4, 17}` → mantém **`4`**. Destreinado → resultado **`4`**.
- Perícia com `somenteTreinada: true` e grau Destreinado → **erro** ("perícia somente treinada não pode ser destreinada").

## 14. Patente, Prestígio e limites de itens por categoria

- Valores **livres e editáveis** pelo usuário em todas as fases.
- **Fase 1: sem bloqueio automático.** A aplicação apenas **exibe e organiza visualmente** (ex.: agrupar inventário por categoria, exibir Patente/Prestígio como campos da ficha).
- Nenhum cálculo, validação ou alerta de excedente pode depender desses valores na Fase 1.

## 15. Regras fora do escopo atual (escopo futuro)

Listadas apenas como planejamento — **não implementar** sem nova especificação:

- Pontos de Determinação.
- Mecânicas de terror/medo.
- Recursos contados.
- Regras, fórmulas, textos ou conteúdo de suplementos oficiais pagos.
- Qualquer edição diferente de `op-1e` (o motor já deve suportar, o conteúdo não).
- Interlúdio (refeição, dormir, relaxar, exercitar-se, ler, manutenção e revisar caso): especificação própria em [`docs/INTERLUDIO.md`](INTERLUDIO.md); **não implementado** no motor nem no schema atual.

## 16. Variantes opcionais genéricas de mesa

As variantes abaixo são preferências locais do navegador, independentes do documento da ficha. São desligadas por padrão, não alteram `versaoSchema: "1.0.0"`, não são exportadas no JSON e não são sincronizadas com Supabase. Podem ser definidas globalmente ou substituídas por ficha.

- **Crítico com bônus fixo:** quando ativado, o multiplicador também incide sobre termos inteiros da expressão, preservando o sinal original. Desligado, apenas a quantidade de dados é multiplicada.
- **Transcender sem desconto automático:** mantém `niveisTranscender` como registro, mas não reduz o máximo de Sanidade.
- **Graus sem requisito de NEX:** permite selecionar e testar graus de treinamento sem validar o NEX mínimo.
- **Perícia somente treinada destreinada:** permite a rolagem excepcional no grau Destreinado e apresenta aviso na interface.
- **Ocultar alertas de sobrecarga:** conserva os valores reais de espaços usados e máximos, mas retorna o estado visual como normal.
- **Orientação de reserva alternativa:** apenas apresenta uma orientação para ajustar máximos manualmente por `sobrescreverMax`; não acrescenta nem reproduz fórmulas de terceiros.

A implementação vive em `src/lib/regras/opcionais.ts` (funções puras) e `src/lib/config/regrasOpcionaisStorage.ts` (persistência local isolada). Todos os parâmetros adicionados ao motor são opcionais e preservam o comportamento padrão quando omitidos.
- Patente/Prestígio com bloqueio automático e limites de categoria impostos.
