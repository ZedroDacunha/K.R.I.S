# Interlúdio — especificação de regras e escopo futuro

> **Status:** especificação apenas. Nada desta mecânica está implementado no código, no schema da ficha ou no Supabase. Este documento registra a matemática, o contrato de dados proposto e os critérios de aceite para uma implementação futura.
>
> Texto autoral em PT-BR, baseado no material de referência do autor para uso pessoal. Não reproduz o capítulo do livro; nomes de ações e números estruturais são mantidos para que a mesa reconheça a regra.

## 1. O que é uma cena de interlúdio

Uma cena de interlúdio é o intervalo entre as cenas de ação e investigação. O mestre decide quando ela começa e termina; não existe duração fixa em horas.

- Serve para descansar, recuperar recursos, planejar e revisar pistas.
- Em geral acontece em um lugar seguro (esconderijo, hotel, pousada).
- Personagens ao relento, sem acampamento, não podem realizar o interlúdio; essa permissão é sempre do mestre.
- Forçar interlúdios demais pode aumentar a urgência das próximas cenas, a critério do mestre. O app apenas registra a decisão, não cria pressão de tempo automática.

## 2. Estrutura da cena

Cada personagem pode realizar **até duas ações** por interlúdio.

| Ação | Limite por interlúdio | Observação |
| --- | --- | --- |
| Alimentar-se | 1 refeição | Conta como uma das duas ações; depende de o mestre permitir acesso ao prato |
| Dormir | 1 vez | Conta como uma das duas ações; recupera PV e PE |
| Relaxar | 1 vez | Conta como uma das duas ações; recupera Sanidade |
| Exercitar-se | 1 vez por ação | Conta como uma das duas ações; cria bônus de +1d6 |
| Ler | 1 vez por ação | Conta como uma das duas ações; cria bônus de +1d6 |
| Manutenção | 1 vez por ação | Conta como uma das duas ações; restaura um item |
| Revisar Caso | repetível na cena | Conta como uma das duas ações por uso |

A refeição é uma ação e o benefício do prato só dispara se a ação combinada também for feita no mesmo interlúdio. Por isso, comer e dormir consome as duas vagas; comer e relaxar também.

O mestre pode aplicar restrições narrativas: lugar, acesso a comida, acesso a um descanso melhor ou possibilidade de recuar da missão. O aplicativo deve exibir essas decisões como escolhas do mestre, não como bloqueios automáticos rígidos.

## 3. Alimentar-se

Um personagem só se beneficia de **uma refeição por interlúdio**, e apenas se o mestre considerar que o prato está disponível.

| Prato | Benefício | Condição |
| --- | --- | --- |
| Favorito | +2 Sanidade adicionais | Só se realizar **Relaxar** no mesmo interlúdio |
| Nutritivo | Aumenta a recuperação de PV em uma vez | Só se realizar **Dormir** no mesmo interlúdio |
| Energético | Aumenta a recuperação de PE em uma vez | Só se realizar **Dormir** no mesmo interlúdio |
| Rápido | +5 no teste de perícia | Só no **Revisar Caso** do mesmo interlúdio |

Como comer ocupa uma das duas ações, as combinações que dependem de prato sempre usam as duas vagas do interlúdio.

### Origem Chef

A origem **Chef** (`Ingrediente Secreto`) permite que a refeição conceda **dois pratos** e que os benefícios se acumulem. A implementação futura deve:

- permitir dois pratos distintos na mesma refeição;
- aplicar os dois benefícios quando as condições forem satisfeitas;
- impedir mais de dois pratos ou refeições repetidas no mesmo interlúdio;
- manter o limite de uma refeição por personagem por interlúdio.

Cada prato incide apenas no recurso indicado: Nutritivo soma ao multiplicador de PV, Energético soma ao de PE. Com os dois pratos, os dois recursos recebem o respectivo aumento, sem somar o bônus de um no outro.

## 4. Dormir

Dormir recupera **PV e PE** iguais ao **limite de PE por turno** da ficha, multiplicado pela condição de descanso.

| Condição | Multiplicador |
| --- | --- |
| Precária | 0,5× |
| Normal | 1× |
| Confortável | 2× |
| Luxuosa | 3× |

Fórmula proposta:

```text
recuperacaoBase = limitePePorTurno
recuperacaoPV   = floor(recuperacaoBase * multiplicadorPV)
recuperacaoPE   = floor(recuperacaoBase * multiplicadorPE)
```

- O arredondamento para baixo é uma decisão desta especificação para a recuperação precária. Exemplo: limite 7, descanso precário, `floor(7 * 0,5) = 3` PV e 3 PE.
- `Prato Nutritivo` soma `+1` ao multiplicador de PV.
- `Prato Energético` soma `+1` ao multiplicador de PE.
- Os valores finais nunca ultrapassam o máximo efetivo de PV/PE da ficha; a aplicação usa o mesmo cuidado de `sobrescreverMax` já existente no motor.
- Um personagem só dorme uma vez por interlúdio.
- A condição de descanso é escolhida pelo mestre conforme o local e o limite de crédito; o app não compra automaticamente hotel ou item.

Exemplos de conferência:

| Limite PE | Descanso | Prato | PV recuperado | PE recuperado |
| --- | --- | --- | --- | --- |
| 7 | Normal | — | 7 | 7 |
| 7 | Confortável | — | 14 | 14 |
| 7 | Confortável | Nutritivo | 21 | 14 |
| 7 | Precária | Energético | 3 | 10 |
| 12 | Luxuosa | Nutritivo + Energético | 48 | 48 |

O último exemplo exige a origem Chef: PV usa `3 + 1 = 4` e PE usa `3 + 1 = 4`, resultando em `12 * 4 = 48` em cada recurso.

> Limites e condições devem ser sempre lidos da ficha e do motor, nunca digitados no componente.

## 5. Relaxar

Relaxar funciona como Dormir, mas recupera **Sanidade** em vez de PV e PE.

```text
recuperacaoSAN = floor(limitePePorTurno * multiplicadorDescanso)
```

- Só pode ser realizado uma vez por interlúdio.
- Para cada personagem que relaxar no mesmo interlúdio, todos os participantes recuperam **+1 Sanidade adicional**.
- O bônus é por participante que realizou a ação, não por personagem que apenas estava presente.
- `Prato Favorito` adiciona **+2 Sanidade** ao personagem que relaxou.
- A recuperação final nunca ultrapassa o máximo efetivo de Sanidade.

Exemplo: limite 7, descanso confortável, dois personagens relaxando, um deles com Prato Favorito:

- base de cada um: `floor(7 * 2) = 14`;
- bônus de participação: `+2` para todos (dois participantes);
- bônus do Prato Favorito: `+2` apenas para quem comeu o prato.

## 6. Exercitar-se

O personagem recebe um bônus de **+1d6** para um teste baseado em **Agilidade, Força ou Vigor** realizado até o fim da missão.

- O bônus máximo acumulado é igual ao **Vigor** do personagem.
- Cada bônus é usado em um único teste; dois bônus não podem ser somados no mesmo teste.
- O bônus não expira no fim do interlúdio: expira no fim da missão.
- Cada ação de Exercitar-se concede um bônus, até o limite.
- A interface futura apenas **registra** o bônus e o atributo elegível; a rolagem continua no Roll Drawer/mesa.

## 7. Ler

O personagem recebe um bônus de **+1d6** para um teste baseado em **Intelecto ou Presença** realizado até o fim da missão.

- O bônus máximo acumulado é igual ao **Intelecto** do personagem.
- Cada bônus é usado em um único teste.
- O bônus expira no fim da missão.
- Ler não é rolagem automática; a interface registra a leitura e o bônus.

## 8. Manutenção

O personagem conserta um item quebrado e o devolve ao máximo de PV do item.

O schema atual de `ItemInventario` **não possui PV/integridade de item**. Para implementar esta ação sem inventar uma regra nova, a especificação propõe uma destas alternativas:

1. adicionar um campo opcional de integridade ao item (fora do escopo desta especificação);
2. registrar a manutenção como texto estruturado no interlúdio (`itensMantidos`) e deixar o controle numérico para uma fase posterior.

Enquanto não houver campo de PV de item, a UI não deve exibir “PV restaurado” como se fosse um número calculado. Pode exibir “Item restaurado ao máximo” e guardar a referência do item.

## 9. Revisar Caso

O jogador escolhe uma cena de investigação anterior, narra como o personagem estuda o material e escolhe uma perícia apropriada. O mestre define a DT conforme a cena original.

- Pode ser repetido na mesma cena de interlúdio.
- Se passar, o personagem recebe uma pista complementar que havia deixado passar.
- Se todas as pistas da cena já foram encontradas, o mestre confirma a conclusão.
- `Prato Rápido` concede **+5** ao teste de Revisar Caso do mesmo interlúdio.
- O app não rola o teste: apenas registra a cena, a perícia, o resultado informado e a pista em texto livre.
- O app não possui um banco de pistas por cena; a pista fica em texto livre nesta fase.

## 10. Contrato de dados proposto (não implementado)

Para uma implementação futura, o campo deve ser **opcional** em `Ficha`, para que fichas antigas e o JSON `1.0.0` continuem válidos sem migração SQL:

```ts
export interface EstadoInterludio {
  ativo: boolean;
  iniciadoEm: string | null;
  encerradoEm: string | null;
  refeicao: {
    pratos: Array<"favorito" | "nutritivo" | "energetico" | "rapido">;
    origemChef: boolean;
  } | null;
  descanso: {
    condicao: "precaria" | "normal" | "confortavel" | "luxuosa";
    dormiu: boolean;
    relaxou: boolean;
  } | null;
  acoes: Array<{
    id: string;
    tipo:
      | "alimentar"
      | "dormir"
      | "relaxar"
      | "exercitar"
      | "ler"
      | "manutencao"
      | "revisar";
    alvo: string | null;
    criadoEm: string;
  }>;
  bonusExercicio: number;
  bonusLeitura: number;
  itensMantidos: string[];
  revisoes: Array<{
    id: string;
    cena: string;
    pericia: string;
    resultado: number | null;
    pista: string;
    pratoRapido: boolean;
  }>;
  anotacoes: string;
}
```

Regras do contrato:

- `interludio` ausente equivale a “sem interlúdio em andamento”; não há migração obrigatória.
- O campo deve ser `.optional()` e estrito dentro do seu próprio objeto.
- `acoes` não pode conter mais de duas entradas por interlúdio, contando também alimentar, dormir e relaxar.
- `dormiu` e `relaxou` são exclusivos de uma vez por interlúdio e precisam estar refletidos em `acoes`.
- `bonusExercicio <= Vigor` e `bonusLeitura <= Intelecto`.
- O estado é da **ficha**, não da sessão do navegador; por isso acompanha IndexedDB, JSON e Supabase.
- A limpeza dos bônus de Exercitar/Ler acontece no fim da missão, não no fim do interlúdio.

## 11. UI proposta (não implementada)

- Um cartão ou aba **Interlúdio** em `/agentes/[id]`, mobile-first.
- Cabeçalho com “Interlúdio ativo”, local/condição de descanso e as duas vagas de ação.
- Seletor de refeição com os quatro pratos e aviso de acesso do mestre.
- Bloco Dormir/Relaxar com prévia de recuperação calculada pelo motor puro.
- Lista de bônus de Exercitar/Ler com contador e limite por atributo.
- Registro de Revisar Caso com cena, perícia, resultado e pista.
- Botão **Encerrar interlúdio**; o mestre decide o fim.
- No modo somente leitura (`/compartilhado/[token]`), exibir o resumo e esconder todas as ações.
- Apenas tokens CSS existentes; alvos de toque com pelo menos 44 px; `prefers-reduced-motion`; ações ocultas em `print:hidden`, com resumo limpo na impressão.

## 12. Motor puro proposto

Quando implementado, a matemática deve viver em `src/lib/regras/interludio.ts`, sem React, DOM, Dexie ou Supabase.

API sugerida:

```ts
export type CondicaoDescanso = "precaria" | "normal" | "confortavel" | "luxuosa";
export type PratoInterludio = "favorito" | "nutritivo" | "energetico" | "rapido";
export type TipoAcaoInterludio =
  | "alimentar"
  | "dormir"
  | "relaxar"
  | "exercitar"
  | "ler"
  | "manutencao"
  | "revisar";

export function multiplicadorDescanso(condicao: CondicaoDescanso): number;
export function calcularRecuperacaoDormir(entrada: {
  limitePePorTurno: number;
  condicao: CondicaoDescanso;
  pratos: readonly PratoInterludio[];
  origemChef: boolean;
  pvAtual: number;
  pvMax: number;
  peAtual: number;
  peMax: number;
}): { pv: number; pe: number };
export function calcularRecuperacaoRelaxar(entrada: {
  limitePePorTurno: number;
  condicao: CondicaoDescanso;
  participantesQueRelaxaram: number;
  pratoFavorito: boolean;
  sanidadeAtual: number;
  sanidadeMax: number;
}): number;
export function podeAdicionarAcao(estado: EstadoInterludio, tipo: TipoAcaoInterludio): boolean;
export function adicionarBonusExercicio(estado: EstadoInterludio, vigor: number): EstadoInterludio;
export function adicionarBonusLeitura(estado: EstadoInterludio, intelecto: number): EstadoInterludio;
```

Todos os limites (`2` ações, `1` refeição, `1` dormir, `1` relaxar, bônus máximos) devem ser constantes exportadas e cobertas por testes.

## 13. Critérios de aceite para implementação futura

1. `src/lib/regras/interludio.ts` é 100% puro e não contém fórmulas duplicadas na UI.
2. Testes Vitest cobrem:
   - duas ações no máximo, contando alimentar, dormir e relaxar;
   - refeição única e origem Chef com dois pratos;
   - multiplicadores de descanso e arredondamento para baixo na condição precária;
   - Prato Nutritivo/Energético e teto de PV/PE;
   - Relaxar com bônus por participante e Prato Favorito;
   - bônus de Exercitar/Ler com teto de Vigor/Intelecto e uso único por teste;
   - manutenção sem inventar PV de item;
   - Revisar Caso repetível e Prato Rápido +5;
   - encerramento do interlúdio preservando bônus até o fim da missão.
3. O campo opcional não quebra fichas antigas, exportação/importação JSON, IndexedDB, Supabase ou Portrait.
4. Nenhuma migração SQL nova é necessária se o campo continuar dentro do documento da ficha.
5. A versão do schema só muda se houver uma decisão explícita em contrário; a proposta é manter `versaoSchema: "1.0.0"`.
6. O modo somente leitura mostra o resumo e não oferece ações.
7. `npm run lint`, `npm test` e `npm run build` verdes.

## 14. Pendências de decisão

- Arredondamento da recuperação precária: esta especificação propõe `floor`.
- Manutenção: criar integridade de item ou registrar apenas a restauração textual?
- Revisar Caso: texto livre é suficiente ou será necessário um catálogo de pistas por cena?
- O interlúdio será individual por ficha ou haverá um estado compartilhado da campanha no Escudo?
- Como o mestre deve registrar o fim da missão para limpar os bônus de Exercitar/Ler?
