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
 * Apenas tokens CSS; tabela no desktop e cartões no mobile; sem radix/shadcn.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useId, useState } from "react";
import { Dices, Search } from "lucide-react";

import { CampoNumeroFicha } from "@/components/ficha/CampoNumeroFicha";
import {
  AvisoEstado,
  Badge,
  Botao,
  CampoTexto,
  CLASSES_CAMPO,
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
  { valor: "somenteTreinadas", rotulo: "Somente treinadas (*)" },
] as const;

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
        bonusExtras: dados.bonus,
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
          bonusExtras: dados.bonus,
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
      className="min-w-0 rounded-xl border border-border/70 bg-card/40"
      aria-labelledby={`${idBase}-titulo`}
    >
      <div className="space-y-3 p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id={`${idBase}-titulo`} className="text-sm font-semibold text-foreground">
            Perícias ({pericias.length})
          </h2>
          <p className="text-[11px] text-muted-foreground">
            {treinadas} com grau ≥ Treinado · referência da criação:{" "}
            {iniciais.periciasTreinaveisTotal} ({iniciais.escolhasClasseTotal} da classe +{" "}
            {iniciais.escolhasOrigem} da Origem) · orientativo, sem travar progressão
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <CampoTexto
            id={`${idBase}-busca`}
            rotulo="Buscar perícia"
            placeholder="Ex.: percepção"
            value={busca}
            onChange={(evento) => setBusca(evento.target.value)}
            autoComplete="off"
          />
          <SelectCampo
            id={`${idBase}-filtro-grau`}
            rotulo="Visualização"
            value={filtroGrau}
            onChange={(evento) => setFiltroGrau(evento.target.value as FiltroGrau)}
            opcoes={[...OPCOES_FILTRO_GRAU]}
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
          />
          <div className="flex items-end">
            <p className="text-[11px] leading-snug text-muted-foreground">
              Mostrando {filtradas.length} de {pericias.length}. <span aria-hidden="true">*</span>{" "}
              = somente treinada.
            </p>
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
          {/* Desktop */}
          <div className="hidden border-t border-border md:block">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                  <th scope="col" className="px-3 py-2 font-medium">
                    Perícia
                  </th>
                  <th scope="col" className="px-2 py-2 font-medium">
                    Atributo
                  </th>
                  <th scope="col" className="px-2 py-2 font-medium">
                    Grau
                  </th>
                  <th scope="col" className="w-24 px-2 py-2 font-medium">
                    Bônus
                  </th>
                  <th scope="col" className="px-2 py-2 font-medium">
                    Total
                  </th>
                  <th scope="col" className="px-2 py-2 font-medium">
                    Dados
                  </th>
                  <th scope="col" className="px-2 py-2 text-right font-medium">
                    Teste
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtradas.map((pericia) => {
                  const dados = dadosDe(pericia);
                  return (
                    <tr key={pericia.chave} className={cn("border-b border-border/60 align-middle", dados.grau !== "destreinado" && "bg-pericia-treinada/5")}>
                      <th scope="row" className="px-3 py-2 text-left font-normal">
                        <span className={cn("font-medium", dados.grau !== "destreinado" ? "text-pericia-treinada" : "text-foreground")}>{pericia.nome}</span>
                        {pericia.somenteTreinada ? (
                          <span
                            className="ml-1 text-accent"
                            title="Somente treinada"
                            aria-label="Somente treinada"
                          >
                            *
                          </span>
                        ) : null}
                        {dados.atributo !== pericia.atributoPadrao ? (
                          <Badge variante="destaque" className="ml-1.5">
                            Alt.
                          </Badge>
                        ) : null}
                        <AvisoGrau
                          pericia={pericia}
                          dados={dados}
                          nex={ficha.progressao.nex}
                          liberarGrausSemNex={regrasOpcionais?.liberarGrausTreinamentoSemNex}
                          onReajustar={(grau) => alterarPericia(pericia, { grau })}
                        />
                      </th>
                      <td className="px-2 py-2">
                        <SeletorAtributo
                          id={`${idBase}-desk-atributo-${pericia.chave}`}
                          rotulo={pericia.nome}
                          valor={dados.atributo}
                          onValor={(atributo) => alterarPericia(pericia, { atributo })}
                        />
                      </td>
                      <td className="px-2 py-2">
                        <SeletorGrau
                          id={`${idBase}-desk-grau-${pericia.chave}`}
                          rotulo={pericia.nome}
                          valor={dados.grau}
                          nex={ficha.progressao.nex}
                          liberarGrausSemNex={regrasOpcionais?.liberarGrausTreinamentoSemNex}
                          onValor={(grau) => alterarPericia(pericia, { grau })}
                        />
                      </td>
                      <td className="px-2 py-2">
                        <CampoBonus
                          id={`${idBase}-desk-bonus-${pericia.chave}`}
                          rotulo={pericia.nome}
                          valor={dados.bonus}
                          onValor={(bonus) => alterarPericia(pericia, { bonus })}
                        />
                      </td>
                      <td className="whitespace-nowrap px-2 py-2 tabular-nums text-foreground">
                        {formatarComSinal(bonusGrauTreinamento(dados.grau) + dados.bonus)}
                      </td>
                      <td className="whitespace-nowrap px-2 py-2 text-xs tabular-nums text-muted-foreground">
                        {ficha.atributos[dados.atributo] === 0
                          ? "2d20↓"
                          : `${ficha.atributos[dados.atributo]}d20↑`}
                      </td>
                      <td className="px-2 py-2 text-right">
                        <BotaoTeste pericia={pericia} dados={dados} onRolar={() => rolarPericia(pericia)} permitirSomenteTreinadaSemTreino={regrasOpcionais?.permitirPericiaSomenteTreinadaSemTreino} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile */}
          <ul className="divide-y divide-border border-t border-border md:hidden">
            {filtradas.map((pericia) => {
              const dados = dadosDe(pericia);
              return (
                <li key={pericia.chave} className={cn("space-y-2 p-3", dados.grau !== "destreinado" && "border-l-2 border-pericia-treinada bg-pericia-treinada/5")}>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={cn("text-sm font-medium", dados.grau !== "destreinado" ? "text-pericia-treinada" : "text-foreground")}>{pericia.nome}</span>
                    {pericia.somenteTreinada ? (
                      <span
                        className="text-accent"
                        title="Somente treinada"
                        aria-label="Somente treinada"
                      >
                        *
                      </span>
                    ) : null}
                    {dados.atributo !== pericia.atributoPadrao ? (
                      <Badge variante="destaque">Alt.</Badge>
                    ) : null}
                    <span className="ml-auto text-xs tabular-nums text-muted-foreground">
                      {formatarComSinal(bonusGrauTreinamento(dados.grau) + dados.bonus)} ·{" "}
                      {ficha.atributos[dados.atributo] === 0
                        ? "2d20↓"
                        : `${ficha.atributos[dados.atributo]}d20↑`}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1 text-[11px] text-muted-foreground">
                      <span>Atributo</span>
                      <SeletorAtributo
                        id={`${idBase}-mob-atributo-${pericia.chave}`}
                        rotulo={pericia.nome}
                        valor={dados.atributo}
                        onValor={(atributo) => alterarPericia(pericia, { atributo })}
                      />
                    </label>
                    <label className="space-y-1 text-[11px] text-muted-foreground">
                      <span>Grau</span>
                      <SeletorGrau
                        id={`${idBase}-mob-grau-${pericia.chave}`}
                        rotulo={pericia.nome}
                        valor={dados.grau}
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
                    />
                    <div className="flex items-end">
                      <BotaoTeste
                        pericia={pericia}
                        dados={dados}
                        onRolar={() => rolarPericia(pericia)}
                        permitirSomenteTreinadaSemTreino={regrasOpcionais?.permitirPericiaSomenteTreinadaSemTreino}
                        larguraTotal
                      />
                    </div>
                  </div>

                  <AvisoGrau
                    pericia={pericia}
                    dados={dados}
                    nex={ficha.progressao.nex}
                    liberarGrausSemNex={regrasOpcionais?.liberarGrausTreinamentoSemNex}
                    onReajustar={(grau) => alterarPericia(pericia, { grau })}
                  />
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
// Controles reutilizados pela tabela (desktop) e pelos cartões (mobile)
// ---------------------------------------------------------------------------

const CLASSES_CONTROLE_COMPACTO = cn(CLASSES_CAMPO, "h-8 px-2 py-1 text-xs");

const OPCOES_ATRIBUTO = ATRIBUTOS.map((atributo) => ({
  valor: atributo.chave,
  rotulo: atributo.chave.toUpperCase(),
}));

const OPCOES_GRAU = GRAUS_TREINAMENTO.map((grau) => ({
  valor: grau.chave,
  rotulo: `${grau.rotulo} +${grau.bonus}`,
}));

function SeletorAtributo({
  id,
  rotulo,
  valor,
  onValor,
}: {
  id: string;
  rotulo: string;
  valor: ChaveAtributo;
  onValor: (valor: ChaveAtributo) => void;
}) {
  return (
    <select
      id={id}
      value={valor}
      aria-label={`Atributo efetivo de ${rotulo}`}
      onChange={(evento) => onValor(evento.target.value as ChaveAtributo)}
      className={cn(CLASSES_CONTROLE_COMPACTO, "w-full")}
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
  nex,
  liberarGrausSemNex = false,
  onValor,
}: {
  id: string;
  rotulo: string;
  valor: GrauTreinamento;
  nex: number;
  liberarGrausSemNex?: boolean;
  onValor: (valor: GrauTreinamento) => void;
}) {
  return (
    <select
      id={id}
      value={valor}
      aria-label={`Grau de treinamento de ${rotulo}`}
      onChange={(evento) => onValor(evento.target.value as GrauTreinamento)}
      className={cn(CLASSES_CONTROLE_COMPACTO, "w-full")}
    >
      {OPCOES_GRAU.map((opcao) => (
        <option
          key={opcao.valor}
          value={opcao.valor}
          disabled={!grauLiberadoParaNex(opcao.valor, nex, { liberarGrausSemNex })}
        >
          {opcao.rotulo}
        </option>
      ))}
    </select>
  );
}

function CampoBonus({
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
  return (
    <CampoNumeroFicha
      id={id}
      rotulo={`Bônus extra de ${rotulo}`}
      rotuloOculto
      valor={valor}
      minimo={-99}
      maximo={99}
      onValor={onValor}
    />
  );
}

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
    <div className={cn("space-y-1", larguraTotal && "w-full")}>
      <Botao
        variante="contorno"
        tamanho="sm"
        larguraTotal={larguraTotal}
        onClick={onRolar}
        disabled={bloqueada}
        aria-label={`Rolar teste de ${pericia.nome}`}
        title={bloqueada ? "Somente treinada: escolha Treinado ou mais" : undefined}
      >
        <Dices aria-hidden="true" className="dado-icone h-4 w-4" />
        <span className="sr-only">Rolar teste</span>
      </Botao>
      {bloqueada ? (
        <p className="text-[10px] leading-snug text-estado-sobrecarga">
          Somente treinada — não pode ser usada destreinada.
        </p>
      ) : null}
    </div>
  );
}

function AvisoGrau({
  pericia,
  dados,
  nex,
  liberarGrausSemNex = false,
  onReajustar,
}: {
  pericia: PericiaDef;
  dados: PericiaFicha;
  nex: number;
  liberarGrausSemNex?: boolean;
  onReajustar: (grau: GrauTreinamento) => void;
}) {
  if (grauLiberadoParaNex(dados.grau, nex, { liberarGrausSemNex })) return null;

  const permitido = grauPermitidoParaNex(nex);

  return (
    <p className="mt-1 text-[10px] leading-snug text-estado-sobrecarga">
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
