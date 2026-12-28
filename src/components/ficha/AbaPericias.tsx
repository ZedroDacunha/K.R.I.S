"use client";

/**
 * Aba de Perícias da ficha.
 *
 * Lê as 28 perícias do adaptador da edição (`resolverEdicao(...).pericias`) e
 * permite busca, filtros (todas / treinadas+ / somente treinadas `*` / atributo
 * padrão), troca de atributo efetivo (badge "Alt."), grau limitado por
 * `grauLiberadoParaNex`, bônus extra e rolagem por `calcularResultadoTeste`.
 *
 * O contador de perícias treinadas usa `calcularPericiasIniciais` apenas como
 * referência de criação — nada é travado na progressão.
 *
 * Layout: linhas em CSS Grid (sem `<table>` que estoura a largura), com colunas
 * de tamanho fixo e a coluna do nome flexível (`minmax(0,1fr)`), então nada
 * corta nem vaza para a coluna vizinha em 480px. No mobile (`< md`) cada
 * perícia vira um cartão. Apenas tokens CSS; sem radix/shadcn.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useEffect, useId, useState } from "react";
import { Briefcase, ChevronDown, Weight } from "lucide-react";

import { CampoNumeroFicha } from "@/components/ficha/CampoNumeroFicha";
import { IconeD20 } from "@/components/ui/IconeD20";
import {
  AvisoEstado,
  Badge,
  Botao,
  CampoTexto,
  SelectCampo,
  cn,
} from "@/components/ui/controles";
import { ATRIBUTOS } from "@/lib/dados/atributos";
import type { ChaveAtributo } from "@/lib/dados/atributos";
import { GRAUS_TREINAMENTO } from "@/lib/dados/nex";
import type { GrauTreinamento } from "@/lib/dados/nex";
import type { PericiaDef } from "@/lib/dados/pericias";
import { resolverEdicao } from "@/lib/edicoes/registro";
import { calcularPericiasIniciais } from "@/lib/regras/classes";
import { penalidadeDeCargaNaPericia, periciaSofreCarga } from "@/lib/regras/cargaPericias";
import {
  bonusDeItensNaPericia,
  penalidadeDeKit,
  temKitDaPericia,
} from "@/lib/regras/itensGerais";
import { calcularResumoDerivados } from "@/lib/regras/motor";
import {
  bonusGrauTreinamento,
  calcularResultadoTeste,
  grauLiberadoParaNex,
  grauPermitidoParaNex,
} from "@/lib/regras/teste";
import { normalizarTexto } from "@/lib/utils/texto";
import { useRolagemStore } from "@/store/rolagemStore";
import type { Ficha, PericiaFicha } from "@/schemas/ficha";
import type { RegrasOpcionais } from "@/lib/regras/opcionais";

export interface PropsAbaPericias {
  ficha: Ficha;
  onAtualizar: (parcial: Partial<Ficha> | ((atual: Ficha) => Ficha)) => void;
  regrasOpcionais?: RegrasOpcionais;
}

type FiltroGrau = "todas" | "treinadas" | "somenteTreinadas";
type FiltroAtributo = "todos" | ChaveAtributo;

const OPCOES_FILTRO_GRAU = [
  { valor: "todas", rotulo: "Todas" },
  { valor: "treinadas", rotulo: "Treinadas+" },
  { valor: "somenteTreinadas", rotulo: "Somente *" },
] as const;

/**
 * Grade das linhas no desktop — cabeçalho e corpo usam exatamente esta string.
 *
 * A primeira coluna absorve o espaço restante (`minmax(0,1fr)`): quando o
 * painel fica estreito ela encolhe e trunca o nome, nunca empurra as demais.
 * Ordem das tracks: nome · Atrib. (56px) · **GRAU (68px)** · **BÔN. (60px)** ·
 * **TOTAL (56px)** · **DADOS (64px)** · **ROLAR (48px)**.
 *
 * - `GRAU = 68px`: cabe `+15` (3 caracteres em `tabular-nums`) + a seta
 *   desenhada por nós em `right-1.5`, sem o vão morto que sobrava quando o
 *   `<select>` nativo empurrava a seta para a borda.
 * - `BÔN. = 60px`: cabe `-99`/`+99` centralizado com `px-1` dos dois lados,
 *   então a borda direita do `<input>` aparece inteira.
 * - `TOTAL = 56px`, `DADOS = 64px`, `ROLAR = 48px`: três colunas centradas
 *   (`text-center` no cabeçalho, `justify-center` na célula), com espaço para
 *   `+114`, para `2 + d20 + ↓` e para o botão de 36px sem encostar na borda.
 *   O nome absorve o que sobra, então larguras maiores aqui saem dele.
 */
const GRADE_PERICIAS =
  "grid-cols-[minmax(0,1fr)_56px_68px_60px_56px_64px_48px]";

/** Foco visível padrão dos controles compactos das linhas. */
const CLASSES_FOCO_COMPACTO =
  "focus-visible:outline-none focus-visible:border-accent focus-visible:ring-2 " +
  "focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

/**
 * Caixa comum de `GRAU` e `BÔN.`.
 *
 * `box-border` + `min-w-0` garantem que o padding/borda não somem por fora da
 * track do grid; `h-10` no toque (mobile) e `h-9` a partir de `md` mantêm os
 * dois controles exatamente na mesma altura.
 */
const CLASSES_CAIXA_COMPACTA =
  "box-border h-10 w-full min-w-0 rounded-md border border-border md:h-9";

/**
 * Traduz o valor do atributo na "parada" de dados do teste.
 *
 * Atributo 0 → `2d20` pegando o **menor** (↓); qualquer outro → `Nd20` pegando
 * o **maior** (↑). É a mesma leitura que o texto antigo (`2d20↓` / `Nd20↑`)
 * fazia, agora em pedaços para a coluna `DADOS` montar `1 + d20 + ↑`.
 */
function resolverParada(valorAtributo: number): { quantidade: number; pegaMenor: boolean } {
  return valorAtributo === 0
    ? { quantidade: 2, pegaMenor: true }
    : { quantidade: valorAtributo, pegaMenor: false };
}

/** Formata o bônus fixo com sinal (ex.: +12, −1, +0). */
function formatarComSinal(valor: number): string {
  return valor >= 0 ? `+${valor}` : `−${Math.abs(valor)}`;
}

/** Aba de perícias com busca, filtros, graus e rolagem. */
export function AbaPericias({ ficha, onAtualizar, regrasOpcionais }: PropsAbaPericias) {
  const idBase = useId();

  const [busca, setBusca] = useState("");
  const [filtroGrau, setFiltroGrau] = useState<FiltroGrau>("todas");
  const [filtroAtributo, setFiltroAtributo] = useState<FiltroAtributo>("todos");
  const [erroRolagem, setErroRolagem] = useState<string | null>(null);

  const registrarRolagem = useRolagemStore((estado) => estado.registrarRolagem);

  const edicao = resolverEdicao(ficha.edicaoId);
  // Sobrecarga (cap. 3) e proteção pesada (tabela 3.6): −5 em cada fonte, só
  // nas perícias marcadas com Carga na tabela 2.1.
  const derivados = calcularResumoDerivados(ficha, regrasOpcionais);
  const sobrecarregado = derivados.carga.penalidades.sobrecarregado;
  const penalidadeDaProtecao = derivados.protecao.penalidadeCarga;
  // Mesa que não usa a regra a risca pode desligar cada penalidade nas regras
  // opcionais; os símbolos continuam explicando de onde vem o total.
  const ignorarCarga = regrasOpcionais?.ignorarPenalidadeDeCarga === true;
  const ignorarKit = regrasOpcionais?.ignorarPenalidadeDeKit === true;
  const penalidadeDaPericia = (pericia: PericiaDef) =>
    ignorarCarga
      ? 0
      : penalidadeDeCargaNaPericia(pericia.chave, sobrecarregado) +
        (periciaSofreCarga(pericia.chave) ? penalidadeDaProtecao : 0);
  // Acessórios da tabela 3.8: +2 no máximo por perícia (não cumulativo).
  const bonusDaPericia = (pericia: PericiaDef) =>
    bonusDeItensNaPericia(ficha.inventario.itens, pericia.chave);
  // Kit de perícia (tabela 2.1): sem o kit, −5 no teste.
  const penalidadeDeKitDaPericia = (pericia: PericiaDef) =>
    ignorarKit
      ? 0
      : penalidadeDeKit(pericia.usaKit, temKitDaPericia(ficha.inventario.itens, pericia.chave));
  const pericias = edicao.pericias.listar();
  const iniciais = calcularPericiasIniciais(ficha.classe, ficha.atributos.int);

  /** Estado da perícia na ficha (padrão quando ainda não registrada). */
  const dadosDe = (pericia: PericiaDef): PericiaFicha =>
    ficha.pericias[pericia.chave] ?? {
      grau: "destreinado",
      atributo: pericia.atributoPadrao,
      bonus: 0,
    };

  const treinadas = pericias.filter((pericia) => dadosDe(pericia).grau !== "destreinado").length;
  const termo = normalizarTexto(busca);

  const filtradas = pericias.filter((pericia) => {
    const dados = dadosDe(pericia);
    if (filtroAtributo !== "todos" && pericia.atributoPadrao !== filtroAtributo) return false;
    if (filtroGrau === "treinadas" && dados.grau === "destreinado") return false;
    if (filtroGrau === "somenteTreinadas" && !pericia.somenteTreinada) return false;
    if (termo.length > 0 && !normalizarTexto(pericia.nome).includes(termo)) return false;
    return true;
  });

  const alterarPericia = (pericia: PericiaDef, parcial: Partial<PericiaFicha>) => {
    onAtualizar((atual) => {
      const atualDados: PericiaFicha = atual.pericias[pericia.chave] ?? {
        grau: "destreinado",
        atributo: pericia.atributoPadrao,
        bonus: 0,
      };
      return {
        ...atual,
        pericias: { ...atual.pericias, [pericia.chave]: { ...atualDados, ...parcial } },
      };
    });
  };

  const rolarPericia = (pericia: PericiaDef) => {
    const dados = dadosDe(pericia);
    const titulo = `Perícia: ${pericia.nome}`;

    try {
      const resultado = calcularResultadoTeste({
        chavePericia: pericia.chave,
        somenteTreinada: pericia.somenteTreinada,
        atributo: ficha.atributos[dados.atributo],
        grau: dados.grau,
        nex: ficha.progressao.nex,
        bonusExtras:
          dados.bonus +
          penalidadeDaPericia(pericia) +
          bonusDaPericia(pericia) +
          penalidadeDeKitDaPericia(pericia),
        liberarGrausSemNex: regrasOpcionais?.liberarGrausTreinamentoSemNex,
        permitirSomenteTreinadaSemTreino: regrasOpcionais?.permitirPericiaSomenteTreinadaSemTreino,
      });

      registrarRolagem({
        tipo: "teste",
        titulo,
        notacao: resultado.notacao,
        atributoValor: resultado.atributo,
        rolados: resultado.rolados,
        mantido: resultado.mantido,
        descartados: resultado.descartados,
        grau: resultado.grau,
        bonusGrau: resultado.bonusGrau,
        bonusExtras: resultado.bonusExtras,
        total: resultado.total,
        parametrosRepeticao: {
          titulo,
          atributo: ficha.atributos[dados.atributo],
          grau: dados.grau,
          nex: ficha.progressao.nex,
          bonusExtras:
          dados.bonus +
          penalidadeDaPericia(pericia) +
          bonusDaPericia(pericia) +
          penalidadeDeKitDaPericia(pericia),
          somenteTreinada: pericia.somenteTreinada,
          chavePericia: pericia.chave,
        },
      });
      setErroRolagem(resultado.aviso ?? null);
    } catch (causa) {
      setErroRolagem(causa instanceof Error ? causa.message : String(causa));
    }
  };

  return (
    <section
      className="min-w-0 overflow-hidden rounded-md border border-border/70 bg-card/40"
      aria-labelledby={`${idBase}-titulo`}
    >
      <div className="min-w-0 space-y-2.5 p-3 sm:p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h2
            id={`${idBase}-titulo`}
            className="text-sm font-semibold tracking-[0.02em] text-foreground"
            title={`Referência da criação: ${iniciais.periciasTreinaveisTotal} perícias (${iniciais.escolhasClasseTotal} da classe + ${iniciais.escolhasOrigem} da Origem) · orientativo, sem travar progressão`}
          >
            Perícias ({treinadas}/{pericias.length})
          </h2>
        </div>

        <div className="grid min-w-0 grid-cols-1 gap-2.5">
          <CampoTexto
            id={`${idBase}-busca`}
            rotulo="Buscar perícia"
            placeholder="Ex.: percepção"
            value={busca}
            onChange={(evento) => setBusca(evento.target.value)}
            autoComplete="off"
          />
          <div className="grid min-w-0 grid-cols-2 gap-2.5">
            <SelectCampo
              id={`${idBase}-filtro-grau`}
              rotulo="Visualização"
              value={filtroGrau}
              onChange={(evento) => setFiltroGrau(evento.target.value as FiltroGrau)}
              opcoes={[...OPCOES_FILTRO_GRAU]}
              className="min-w-0 text-xs sm:text-sm"
            />
            <SelectCampo
              id={`${idBase}-filtro-atributo`}
              rotulo="Atributo padrão"
              value={filtroAtributo}
              onChange={(evento) => setFiltroAtributo(evento.target.value as FiltroAtributo)}
              opcoes={[
                { valor: "todos", rotulo: "Todos" },
                ...ATRIBUTOS.map((atributo) => ({
                  valor: atributo.chave,
                  rotulo: atributo.chave.toUpperCase(),
                })),
              ]}
              className="min-w-0 text-xs sm:text-sm"
            />
          </div>
        </div>

        {erroRolagem ? (
          <AvisoEstado variante={erroRolagem.startsWith("Rolagem liberada") ? "info" : "erro"} titulo={erroRolagem.startsWith("Rolagem liberada") ? "Exceção opcional utilizada" : "Rolagem não realizada"}>
            {erroRolagem}
          </AvisoEstado>
        ) : null}
      </div>

      {filtradas.length === 0 ? (
        <p className="border-t border-border p-4 text-sm text-muted-foreground">
          Nenhuma perícia corresponde aos filtros atuais.
        </p>
      ) : (
        <>
          {/* Desktop / coluna de perícias: linhas em CSS Grid */}
          <ul className="hidden min-w-0 list-none border-t border-border md:block">
            {/*
              Cabeçalho com a MESMA `GRADE_PERICIAS` do corpo e o mesmo padding
              lateral: qualquer mudança de track tem de acontecer só na
              constante, senão rótulo e campo saem do lugar.
            */}
            <li
              aria-hidden="true"
              className={cn(
                "grid h-9 min-w-0 items-center gap-1.5 border-b border-border/60 px-2 text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground",
                GRADE_PERICIAS
              )}
            >
              <span className="min-w-0 truncate">Perícia</span>
              <span className="text-center">Atrib.</span>
              <span className="text-center">Grau</span>
              <span className="text-center">Bôn.</span>
              <span className="text-center">Total</span>
              <span className="text-center">Dados</span>
              <span className="text-center">Rolar</span>
            </li>

            {filtradas.map((pericia) => {
              const dados = dadosDe(pericia);
              const treinada = dados.grau !== "destreinado";
              const penalidade = penalidadeDaPericia(pericia);
              const bonusItens = bonusDaPericia(pericia);
              const semKit = penalidadeDeKitDaPericia(pericia);
              const total =
                bonusGrauTreinamento(dados.grau) +
                dados.bonus +
                penalidade +
                bonusItens +
                semKit;
              const valorAtributo = ficha.atributos[dados.atributo];
              const dadosDoTeste = resolverParada(valorAtributo);

              return (
                <li
                  key={pericia.chave}
                  className={cn(
                    "grid min-h-[48px] min-w-0 items-center gap-1.5 border-b border-border/50 px-2 py-1.5",
                    GRADE_PERICIAS,
                    treinada && "bg-pericia-treinada/5"
                  )}
                >
                  <span className="flex min-w-0 items-center gap-1">
                    <span
                      className={cn(
                        "min-w-0 truncate text-[13px] font-medium",
                        treinada ? "text-pericia-treinada" : "text-foreground"
                      )}
                      title={pericia.nome}
                    >
                      {pericia.nome}
                    </span>
                    {pericia.somenteTreinada ? (
                      <span
                        className="shrink-0 text-accent"
                        title="Somente treinada"
                        aria-label="Somente treinada"
                      >
                        *
                      </span>
                    ) : null}
                    {penalidade !== 0 ? (
                      <span
                        role="img"
                        aria-label={`Penalidade de carga: ${penalidade} nos testes desta perícia`}
                        title={`Penalidade de carga: ${penalidade} nos testes desta perícia`}
                        className="inline-flex shrink-0 items-center text-accent"
                      >
                        <Weight aria-hidden="true" className="h-3 w-3" />
                      </span>
                    ) : null}
                    {bonusItens !== 0 ? (
                      <Badge
                        variante="sucesso"
                        className="shrink-0 px-1 py-0 text-[9px]"
                        title={`Acessório (tabela 3.8): ${formatarComSinal(bonusItens)} nos testes desta perícia`}
                      >
                        +{bonusItens}
                      </Badge>
                    ) : null}
                    {semKit !== 0 ? (
                      <span
                        role="img"
                        aria-label={`Sem o kit da perícia: ${semKit} no teste (tabela 2.1)`}
                        title={`Sem o kit da perícia: ${semKit} no teste (tabela 2.1)`}
                        className="inline-flex shrink-0 items-center text-accent"
                      >
                        <Briefcase aria-hidden="true" className="h-3 w-3" />
                      </span>
                    ) : null}
                    {dados.atributo !== pericia.atributoPadrao ? (
                      <Badge variante="destaque" className="shrink-0 px-1 py-0 text-[9px]">
                        Alt.
                      </Badge>
                    ) : null}
                  </span>

                  <SeletorAtributo
                    id={`${idBase}-desk-atributo-${pericia.chave}`}
                    rotulo={pericia.nome}
                    valor={dados.atributo}
                    treinada={treinada}
                    onValor={(atributo) => alterarPericia(pericia, { atributo })}
                  />

                  <SeletorGrau
                    id={`${idBase}-desk-grau-${pericia.chave}`}
                    rotulo={pericia.nome}
                    valor={dados.grau}
                    treinada={treinada}
                    nex={ficha.progressao.nex}
                    liberarGrausSemNex={regrasOpcionais?.liberarGrausTreinamentoSemNex}
                    onValor={(grau) => alterarPericia(pericia, { grau })}
                  />

                  <CampoBonusCompacto
                    id={`${idBase}-desk-bonus-${pericia.chave}`}
                    rotulo={pericia.nome}
                    valor={dados.bonus}
                    onValor={(bonus) => alterarPericia(pericia, { bonus })}
                  />

                  <span className="flex min-w-0 items-center justify-center">
                    <span
                      className={cn(
                        "whitespace-nowrap font-mono text-sm font-semibold tabular-nums",
                        treinada ? "text-pericia-treinada" : "text-foreground"
                      )}
                    >
                      {formatarComSinal(total)}
                    </span>
                  </span>

                  <CelulaDados
                    quantidade={dadosDoTeste.quantidade}
                    pegaMenor={dadosDoTeste.pegaMenor}
                    treinada={treinada}
                  />

                  <div className="flex justify-center">
                    <BotaoTeste
                      pericia={pericia}
                      dados={dados}
                      onRolar={() => rolarPericia(pericia)}
                      permitirSomenteTreinadaSemTreino={regrasOpcionais?.permitirPericiaSomenteTreinadaSemTreino}
                    />
                  </div>

                  <AvisoGrau
                    pericia={pericia}
                    dados={dados}
                    nex={ficha.progressao.nex}
                    liberarGrausSemNex={regrasOpcionais?.liberarGrausTreinamentoSemNex}
                    onReajustar={(grau) => alterarPericia(pericia, { grau })}
                    className="col-span-full"
                  />
                </li>
              );
            })}
          </ul>

          {/* Mobile: linha compacta — detalhes só a pedido, nada amontoado */}
          <ul className="border-t border-border md:hidden">
            {filtradas.map((pericia) => {
              const dados = dadosDe(pericia);
              const treinada = dados.grau !== "destreinado";
              const valorAtributo = ficha.atributos[dados.atributo];
              const bonusGrau = bonusGrauTreinamento(dados.grau);
              const penalidade = penalidadeDaPericia(pericia);
              const bonusItens = bonusDaPericia(pericia);
              const semKit = penalidadeDeKitDaPericia(pericia);
              const parada = resolverParada(valorAtributo);
              return (
                <li
                  key={pericia.chave}
                  className={cn(
                    "min-w-0 border-b border-border/50 last:border-b-0",
                    treinada && "bg-pericia-treinada/5"
                  )}
                >
                  <details className="group/pericia min-w-0">
                    <summary className="flex min-w-0 cursor-pointer list-none items-center gap-2 px-3 py-2.5 transicao-ui hover:bg-muted/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
                      <span className="min-w-0 flex-1">
                        <span className="flex min-w-0 items-center gap-1.5">
                          <span
                            className={cn(
                              "truncate text-[15px] leading-tight",
                              treinada ? "text-pericia-treinada" : "text-foreground"
                            )}
                            title={pericia.nome}
                          >
                            {pericia.nome}
                          </span>
                          {pericia.somenteTreinada ? (
                            <span
                              className="shrink-0 text-accent"
                              title="Somente treinada"
                              aria-label="Somente treinada"
                            >
                              *
                            </span>
                          ) : null}
                          {dados.atributo !== pericia.atributoPadrao ? (
                            <Badge variante="destaque" className="shrink-0 px-1 py-0 text-[9px]">
                              Alt.
                            </Badge>
                          ) : null}
                        </span>
                        <span className="mt-0.5 flex min-w-0 items-center gap-1 font-mono text-[11px] tabular-nums text-muted-foreground">
                          <span className="shrink-0">{dados.atributo.toUpperCase()}</span>
                          <span aria-hidden="true" className="shrink-0">
                            ·
                          </span>
                          <span
                            role="img"
                            aria-label={`${parada.quantidade} ${
                              parada.quantidade === 1 ? "dado" : "dados"
                            } de 20 lados, ${parada.pegaMenor ? "manter o menor" : "manter o maior"}`}
                            className="inline-flex min-w-0 items-center gap-1"
                          >
                            <span className="shrink-0 leading-none">{parada.quantidade}</span>
                            <IconeD20 className="h-3 w-3" />
                            <span aria-hidden="true" className="shrink-0">
                              {parada.pegaMenor ? "↓" : "↑"}
                            </span>
                          </span>
                        </span>
                      </span>
                      <span
                        className={cn(
                          "shrink-0 font-mono text-sm font-semibold tabular-nums",
                          treinada ? "text-pericia-treinada" : "text-foreground"
                        )}
                        title={`Total: ${formatarComSinal(bonusGrau)} de grau ${formatarComSinal(dados.bonus)} de bônus extra${
                          penalidade !== 0 ? `, ${formatarComSinal(penalidade)} de carga` : ""
                        }${bonusItens !== 0 ? ` e ${formatarComSinal(bonusItens)} de acessório` : ""}${
                          semKit !== 0 ? ` e ${formatarComSinal(semKit)} por falta do kit` : ""
                        }`}
                      >
                        {formatarComSinal(
                          bonusGrau + dados.bonus + penalidade + bonusItens + semKit
                        )}
                      </span>
                      <ChevronDown
                        aria-hidden="true"
                        className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-[var(--dur-base)] ease-[var(--ease-out-clean)] group-open/pericia:rotate-180"
                      />
                    </summary>

                    <div className="grid min-w-0 grid-cols-2 gap-2 px-3 pb-3 pt-1">
                      <label className="min-w-0 space-y-1 text-[11px] text-muted-foreground">
                        <span>Atributo</span>
                        <SeletorAtributo
                          id={`${idBase}-mob-atributo-${pericia.chave}`}
                          rotulo={pericia.nome}
                          valor={dados.atributo}
                          treinada={treinada}
                          onValor={(atributo) => alterarPericia(pericia, { atributo })}
                        />
                      </label>
                      <label className="min-w-0 space-y-1 text-[11px] text-muted-foreground">
                        <span>Grau</span>
                        <SeletorGrau
                          id={`${idBase}-mob-grau-${pericia.chave}`}
                          rotulo={pericia.nome}
                          valor={dados.grau}
                          treinada={treinada}
                          nex={ficha.progressao.nex}
                          liberarGrausSemNex={regrasOpcionais?.liberarGrausTreinamentoSemNex}
                          onValor={(grau) => alterarPericia(pericia, { grau })}
                        />
                      </label>
                      <CampoNumeroFicha
                        id={`${idBase}-mob-bonus-${pericia.chave}`}
                        rotulo="Bônus extra"
                        valor={dados.bonus}
                        minimo={-99}
                        maximo={99}
                        onValor={(bonus) => alterarPericia(pericia, { bonus })}
                        className="min-w-0"
                        classNameInput="min-w-0 box-border min-h-[40px] text-center text-sm font-semibold tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                      <div className="flex min-w-0 items-end">
                        <BotaoTeste
                          pericia={pericia}
                          dados={dados}
                          onRolar={() => rolarPericia(pericia)}
                          permitirSomenteTreinadaSemTreino={regrasOpcionais?.permitirPericiaSomenteTreinadaSemTreino}
                          larguraTotal
                        />
                      </div>
                      <AvisoGrau
                        pericia={pericia}
                        dados={dados}
                        nex={ficha.progressao.nex}
                        liberarGrausSemNex={regrasOpcionais?.liberarGrausTreinamentoSemNex}
                        onReajustar={(grau) => alterarPericia(pericia, { grau })}
                        className="col-span-full"
                      />
                    </div>
                  </details>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Controles compactos das linhas (desktop) e dos cartões (mobile)
// ---------------------------------------------------------------------------

/** Classes comuns dos `<select>` compactos das linhas. */
const CLASSES_SELECT_COMPACTO =
  "box-border h-10 w-full min-w-0 rounded-md border border-border bg-muted/40 px-1 text-xs " +
  "focus-visible:outline-none focus-visible:border-accent focus-visible:ring-2 " +
  "focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background " +
  "md:h-9";

const OPCOES_ATRIBUTO = ATRIBUTOS.map((atributo) => ({
  valor: atributo.chave,
  rotulo: atributo.chave.toUpperCase(),
}));

/** Rótulos curtos do grau (`+0`, `+5`…), com o nome completo no `title`. */
const OPCOES_GRAU = GRAUS_TREINAMENTO.map((grau) => ({
  valor: grau.chave,
  rotulo: `+${grau.bonus}`,
  titulo: `${grau.rotulo} (+${grau.bonus})`,
}));

function SeletorAtributo({
  id,
  rotulo,
  valor,
  treinada = false,
  onValor,
}: {
  id: string;
  rotulo: string;
  valor: ChaveAtributo;
  treinada?: boolean;
  onValor: (valor: ChaveAtributo) => void;
}) {
  return (
    <select
      id={id}
      value={valor}
      aria-label={`Atributo efetivo de ${rotulo}`}
      title={`Atributo efetivo de ${rotulo}`}
      onChange={(evento) => onValor(evento.target.value as ChaveAtributo)}
      className={cn(CLASSES_SELECT_COMPACTO, treinada ? "text-pericia-treinada" : "text-foreground")}
    >
      {OPCOES_ATRIBUTO.map((opcao) => (
        <option key={opcao.valor} value={opcao.valor}>
          {opcao.rotulo}
        </option>
      ))}
    </select>
  );
}

function SeletorGrau({
  id,
  rotulo,
  valor,
  treinada = false,
  nex,
  liberarGrausSemNex = false,
  onValor,
}: {
  id: string;
  rotulo: string;
  valor: GrauTreinamento;
  treinada?: boolean;
  nex: number;
  liberarGrausSemNex?: boolean;
  onValor: (valor: GrauTreinamento) => void;
}) {
  const rotuloCompleto =
    GRAUS_TREINAMENTO.find((grau) => grau.chave === valor)?.rotulo ?? valor;

  return (
    // `relative` ancora o chevron: a seta nativa do `<select>` reservava a
    // largura toda da coluna e deixava um vão morto entre `+15` e a seta.
    <div className="relative flex min-w-0 items-center">
      <select
        id={id}
        value={valor}
        aria-label={`Grau de treinamento de ${rotulo}`}
        title={`Grau de ${rotulo}: ${rotuloCompleto}`}
        onChange={(evento) => onValor(evento.target.value as GrauTreinamento)}
        className={cn(
          CLASSES_CAIXA_COMPACTA,
          CLASSES_FOCO_COMPACTO,
          "cursor-pointer appearance-none bg-muted/40 py-0 pl-2.5 pr-6",
          "whitespace-nowrap text-left text-sm font-semibold tabular-nums leading-none",
          treinada ? "text-pericia-treinada" : "text-foreground"
        )}
      >
        {OPCOES_GRAU.map((opcao) => (
          <option
            key={opcao.valor}
            value={opcao.valor}
            title={opcao.titulo}
            disabled={!grauLiberadoParaNex(opcao.valor, nex, { liberarGrausSemNex })}
          >
            {opcao.rotulo}
          </option>
        ))}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute right-1.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
      />
    </div>
  );
}

/**
 * Bônus extra compacto da linha (`BÔN.`, 60px).
 *
 * Não herda `CLASSES_CAMPO`: o `px-3` de lá convivia com o `px-1` do override
 * (o `cn` do projeto só concatena, não faz merge de utilitários) e, somado aos
 * spinners nativos do `type="number"`, estourava a coluna e cortava o dígito.
 * Aqui o padding é explícito, `box-border` + `min-w-0` mantêm tudo dentro da
 * track e os spinners são removidos: nada reserva largura invisível.
 */
function CampoBonusCompacto({
  id,
  rotulo,
  valor,
  onValor,
}: {
  id: string;
  rotulo: string;
  valor: number;
  onValor: (valor: number) => void;
}) {
  const [texto, setTexto] = useState(String(valor));

  useEffect(() => {
    setTexto(String(valor));
  }, [valor]);

  const confirmar = (bruto: string) => {
    const numero = Number(bruto);
    if (bruto.trim().length === 0 || !Number.isFinite(numero) || !Number.isInteger(numero)) {
      return;
    }
    if (numero < -99 || numero > 99) return;
    onValor(numero);
  };

  return (
    <input
      id={id}
      type="number"
      inputMode="numeric"
      step={1}
      min={-99}
      max={99}
      value={texto}
      aria-label={`Bônus extra de ${rotulo}`}
      title={`Bônus extra de ${rotulo}`}
      onChange={(evento) => {
        setTexto(evento.target.value);
        confirmar(evento.target.value);
      }}
      onBlur={() => setTexto(String(valor))}
      className={cn(
        CLASSES_CAIXA_COMPACTA,
        CLASSES_FOCO_COMPACTO,
        "bg-input/70 px-1 py-0 shadow-[inset_0_1px_0_rgb(0_0_0_/_0.25)]",
        "text-center text-sm font-semibold tabular-nums leading-none text-foreground",
        "[appearance:textfield]",
        "[&::-webkit-outer-spin-button]:appearance-none",
        "[&::-webkit-inner-spin-button]:appearance-none"
      )}
    />
  );
}

/**
 * Célula `DADOS`: `quantidade + arte do d20 + seta`, num único eixo centrado.
 *
 * O `role="img"` + `aria-label` fazem o leitor de tela ler a frase inteira
 * ("1 dado de 20 lados, manter o maior") em vez de soletrar "1 ↑".
 */
function CelulaDados({
  quantidade,
  pegaMenor,
  treinada,
}: {
  quantidade: number;
  pegaMenor: boolean;
  treinada: boolean;
}) {
  const descricao = `${quantidade} ${quantidade === 1 ? "dado" : "dados"} de 20 lados, ${
    pegaMenor ? "manter o menor" : "manter o maior"
  }`;

  return (
    <span
      role="img"
      aria-label={descricao}
      title={`${quantidade}d20${pegaMenor ? "↓" : "↑"}`}
      className={cn(
        "inline-flex min-w-0 items-center justify-center gap-1 whitespace-nowrap tabular-nums",
        treinada ? "text-pericia-treinada" : "text-foreground"
      )}
    >
      <span className="font-mono text-sm font-semibold leading-none">{quantidade}</span>
      <IconeD20 className="h-4 w-4" />
      <span
        aria-hidden="true"
        className={cn(
          "text-xs leading-none",
          treinada ? "text-pericia-treinada" : "text-muted-foreground"
        )}
      >
        {pegaMenor ? "↓" : "↑"}
      </span>
    </span>
  );
}

/**
 * Botão de rolagem: só ícone, quadrado e sem texto na linha.
 *
 * Quando a perícia é "somente treinada" e o grau está destreinado, o botão fica
 * desabilitado com `aria-label` e `title` explicando o motivo — nada de texto
 * longo esticando a altura da linha.
 */
function BotaoTeste({
  pericia,
  dados,
  onRolar,
  larguraTotal = false,
  permitirSomenteTreinadaSemTreino = false,
}: {
  pericia: PericiaDef;
  dados: PericiaFicha;
  onRolar: () => void;
  larguraTotal?: boolean;
  permitirSomenteTreinadaSemTreino?: boolean;
}) {
  const bloqueada = pericia.somenteTreinada && dados.grau === "destreinado" && !permitirSomenteTreinadaSemTreino;

  return (
    <Botao
      variante="contorno"
      tamanho="sm"
      larguraTotal={larguraTotal}
      onClick={onRolar}
      disabled={bloqueada}
      aria-label={`Rolar ${pericia.nome}`}
      title={
        bloqueada
          ? "Somente treinada — selecione um grau antes de rolar"
          : `Rolar ${pericia.nome}`
      }
      className={cn(
        // `px-0!` (importante) porque o `cn` do projeto só concatena: o `px-3`
        // do tamanho `sm` do `Botao` venceria por ordem no CSS e espremeria
        // o dado para ~10px.
        "group h-9 w-9 shrink-0 justify-center rounded-lg px-0!",
        "transition-transform duration-[var(--dur-rapida)] ease-[var(--ease-out-clean)] hover:scale-105 active:scale-95",
        "motion-reduce:transform-none motion-reduce:transition-none",
        larguraTotal && "h-11 min-h-[44px] w-full",
        bloqueada && "cursor-not-allowed opacity-40 hover:scale-100 active:scale-100"
      )}
    >
      <IconeD20
        className={cn(
          "h-5 w-5 transition-transform duration-[var(--dur-rapida)] ease-[var(--ease-out-clean)] group-hover:rotate-12 sm:h-6 sm:w-6",
          "motion-reduce:transform-none motion-reduce:transition-none"
        )}
      />
    </Botao>
  );
}

function AvisoGrau({
  pericia,
  dados,
  nex,
  liberarGrausSemNex = false,
  onReajustar,
  className,
}: {
  pericia: PericiaDef;
  dados: PericiaFicha;
  nex: number;
  liberarGrausSemNex?: boolean;
  onReajustar: (grau: GrauTreinamento) => void;
  className?: string;
}) {
  if (grauLiberadoParaNex(dados.grau, nex, { liberarGrausSemNex })) return null;

  const permitido = grauPermitidoParaNex(nex);

  return (
    <p className={cn("mt-1 min-w-0 text-[10px] leading-snug text-estado-sobrecarga", className)}>
      Grau acima do liberado por NEX {nex}%.{" "}
      <button
        type="button"
        onClick={() => onReajustar(permitido)}
        className="underline underline-offset-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        Reajustar para {permitido} ({pericia.nome})
      </button>
    </p>
  );
}
