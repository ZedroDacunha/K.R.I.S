"use client";

/**
 * Etapa 3 do Wizard — Classe, NEX, trilha, Transcender e perícias da classe.
 *
 * Quantidades de perícia vêm de `calcularPericiasIniciais`, o desconto de
 * Sanidade de `calcularPenalidadeTranscender` e os graus liberados de
 * `grauLiberadoParaNex`. O componente não calcula nada por conta própria.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { Check, Minus, Plus } from "lucide-react";

import {
  AvisoEstado,
  Badge,
  Botao,
  CampoTexto,
  Cartao,
  SelectCampo,
  cn,
} from "@/components/ui/controles";
import { CLASSES, CLASSES_POR_CHAVE } from "@/lib/dados/classes";
import type { ChaveClasse } from "@/lib/dados/classes";
import { nexMinimoGrau } from "@/lib/regras/teste";
import { PASSOS_NEX, PASSOS_TRANSCENDER } from "@/lib/dados/nex";
import { PERICIAS, PERICIAS_POR_CHAVE } from "@/lib/dados/pericias";
import type { ChavePericia } from "@/lib/dados/pericias";
import { calcularPenalidadeTranscender } from "@/lib/regras/transcender";
import { grauLiberadoParaNex } from "@/lib/regras/teste";

import { CartaoDerivados } from "./CartaoDerivados";
import {
  gruposDeEscolhaUnica,
  obterPericiasIniciais,
  periciasBloqueadasParaEscolhaLivre,
  periciasObrigatoriasDaClasse,
  validarEtapaClasse,
} from "./estadoWizard";
import type { PropsEtapaWizard } from "./estadoWizard";

/** Rótulo de um grupo de escolha única: "Luta ou Pontaria". */
function rotuloDoGrupo(grupo: readonly ChavePericia[]): string {
  return grupo.map((chave) => PERICIAS_POR_CHAVE[chave].nome).join(" ou ");
}

/** Etapa 3 — classe, NEX, Transcender e perícias da classe. */
export function EtapaClasse({ rascunho, atualizar }: PropsEtapaWizard) {
  const iniciais = obterPericiasIniciais(rascunho);
  const grupos = gruposDeEscolhaUnica(rascunho);
  const obrigatorias = periciasObrigatoriasDaClasse(rascunho);
  const bloqueadasLivres = periciasBloqueadasParaEscolhaLivre(rascunho);
  const validacao = validarEtapaClasse(rascunho);

  const classeDef = CLASSES_POR_CHAVE[rascunho.classe];
  const penalidadePorNivel = classeDef.penalidadeTranscender;
  const transcender = calcularPenalidadeTranscender(
    rascunho.classe,
    rascunho.nex,
    rascunho.niveisTranscender
  );

  const passosTranscenderDisponiveis = PASSOS_TRANSCENDER.filter(
    (passo) => passo >= 10 && passo <= rascunho.nex
  );

  const vagaLivreRestante = iniciais.escolhasLivres - rascunho.periciasClasse.length;

  const alternarTranscender = (passo: number) => {
    const selecionados = rascunho.niveisTranscender;
    atualizar({
      niveisTranscender: selecionados.includes(passo)
        ? selecionados.filter((item) => item !== passo)
        : [...selecionados, passo].sort((a, b) => a - b),
    });
  };

  const escolherNoGrupo = (indice: number, chave: ChavePericia) => {
    const escolhas = [...rascunho.escolhasGrupo];
    escolhas[indice] = escolhas[indice] === chave ? null : chave;
    atualizar({ escolhasGrupo: escolhas });
  };

  const alternarPericiaClasse = (chave: ChavePericia) => {
    if (rascunho.periciasClasse.includes(chave)) {
      atualizar({
        periciasClasse: rascunho.periciasClasse.filter((item) => item !== chave),
      });
      return;
    }
    if (vagaLivreRestante <= 0) return;
    atualizar({ periciasClasse: [...rascunho.periciasClasse, chave] });
  };

  const motivoBloqueio = (chave: ChavePericia): string | null => {
    if (rascunho.periciasOrigem.includes(chave)) return "já escolhida na Origem";
    if (obrigatorias.includes(chave)) return "obrigatória da classe";
    if (rascunho.escolhasGrupo.includes(chave)) return "escolhida em um grupo da classe";
    return null;
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-5">
          <Cartao
            className="card-interativo"
            className="card-interativo"
            titulo="Etapa 3 — Classe, NEX e trilha"
            descricao="O NEX define passo, G e limite de PE por turno; a trilha é um campo livre, sem nomes oficiais embutidos."
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <SelectCampo
                id="classe-selecao"
                rotulo="Classe"
                obrigatorio
                value={rascunho.classe}
                onChange={(evento) =>
                  atualizar({ classe: evento.target.value as ChaveClasse })
                }
                opcoes={CLASSES.map((classe) => ({ valor: classe.chave, rotulo: classe.rotulo }))}
                dica="Define PV/PE/Sanidade e as perícias iniciais."
              />
              <SelectCampo
                id="classe-nex"
                rotulo="NEX"
                obrigatorio
                value={String(rascunho.nex)}
                onChange={(evento) => atualizar({ nex: Number(evento.target.value) })}
                opcoes={PASSOS_NEX.map((passo) => ({
                  valor: String(passo),
                  rotulo: `${passo}%`,
                }))}
                dica="Passos de 5 em 5, mais 99%."
              />
              <CampoTexto
                id="classe-subclasse"
                rotulo="Trilha / subclasse (opcional)"
                placeholder="Texto livre"
                value={rascunho.subclasse}
                onChange={(evento) => atualizar({ subclasse: evento.target.value })}
              />
            </div>
          </Cartao>

          {rascunho.nex >= 10 ? (
            <Cartao
              titulo="Níveis de Transcender"
              descricao={`Cada nível marcado reduz a Sanidade máxima em ${penalidadePorNivel} para ${classeDef.rotulo}. Só aparecem passos já alcançados pelo NEX atual.`}
              espacamento="compacto"
              acoes={
                <Badge variante={transcender.penalidadeAplicada > 0 ? "alerta" : "neutro"}>
                  −{transcender.penalidadeAplicada} SAN
                </Badge>
              }
            >
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Níveis de Transcender">
                {passosTranscenderDisponiveis.map((passo) => {
                  const marcado = rascunho.niveisTranscender.includes(passo);
                  return (
                    <button
                      key={passo}
                      type="button"
                      aria-pressed={marcado}
                      onClick={() => alternarTranscender(passo)}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs transition-colors",
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        marcado
                          ? "border-pericia-treinada/50 bg-pericia-treinada/10 text-pericia-treinada"
                          : "border-border bg-background text-muted-foreground hover:bg-muted"
                      )}
                    >
                      {marcado ? <Check aria-hidden="true" className="h-3 w-3 text-accent" /> : null}
                      NEX {passo}%
                      <span className="text-[10px] opacity-80">−{penalidadePorNivel}</span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-[11px] leading-snug text-muted-foreground">
                Níveis marcados acima do NEX atual não são aplicados pelo motor; ao reduzir o NEX,
                eles são removidos automaticamente.
              </p>
            </Cartao>
          ) : null}

          <Cartao
            titulo={`Perícias da classe — ${rascunho.periciasClasse.length}/${iniciais.escolhasLivres} livres`}
            descricao={`Total de perícias treinadas na criação: ${iniciais.periciasTreinaveisTotal} (${iniciais.escolhasClasseTotal} da classe + ${iniciais.escolhasOrigem} da Origem).`}
            espacamento="compacto"
          >
            <div className="space-y-4">
              {obrigatorias.length > 0 ? (
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    Automáticas da classe
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {obrigatorias.map((chave) => (
                      <Badge key={chave} variante="destaque">
                        {PERICIAS_POR_CHAVE[chave].nome} · treinado
                      </Badge>
                    ))}
                  </div>
                </div>
              ) : null}

              {grupos.map((grupo, indice) => (
                <div key={rotuloDoGrupo(grupo)}>
                  <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    Escolha 1: {rotuloDoGrupo(grupo)}
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {grupo.map((chave) => {
                      const escolhida = rascunho.escolhasGrupo[indice] === chave;
                      const indisponivel =
                        !escolhida && rascunho.periciasOrigem.includes(chave);

                      return (
                        <button
                          key={chave}
                          type="button"
                          aria-pressed={escolhida}
                          disabled={indisponivel}
                          title={
                            indisponivel
                              ? "Esta perícia já foi escolhida na Origem."
                              : undefined
                          }
                          onClick={() => escolherNoGrupo(indice, chave)}
                          className={cn(
                            "rounded-lg border px-2.5 py-1 text-sm transition-colors",
                            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                            "disabled:cursor-not-allowed disabled:opacity-50",
                            escolhida
                              ? "border-pericia-treinada/50 bg-pericia-treinada/10 text-pericia-treinada"
                              : "border-border bg-background text-muted-foreground hover:bg-muted"
                          )}
                        >
                          {PERICIAS_POR_CHAVE[chave].nome}
                        </button>
                      );
                    })}
                  </div>
                  {rascunho.periciasOrigem.some((chave) => grupo.includes(chave)) ? (
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      Uma perícia deste grupo já está na Origem — escolha outra para não repetir.
                    </p>
                  ) : null}
                </div>
              ))}

              <div>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    Escolhas livres
                  </p>
                  <span className="text-[11px] tabular-nums text-muted-foreground">
                    {vagaLivreRestante} restante(s)
                  </span>
                </div>
                <ul className="mt-1.5 grid max-h-72 grid-cols-1 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
                  {PERICIAS.map((pericia) => {
                    const escolhida = rascunho.periciasClasse.includes(pericia.chave);
                    const bloqueio = motivoBloqueio(pericia.chave);
                    const semVaga = !escolhida && vagaLivreRestante <= 0;
                    const desabilitada = Boolean(bloqueio) || semVaga;

                    return (
                      <li key={pericia.chave}>
                        <button
                          type="button"
                          aria-pressed={escolhida}
                          disabled={desabilitada}
                          title={bloqueio ?? undefined}
                          onClick={() => alternarPericiaClasse(pericia.chave)}
                          className={cn(
                            "flex w-full items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left text-sm transition-colors",
                            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                            "disabled:cursor-not-allowed disabled:opacity-50",
                            escolhida
                              ? "border-pericia-treinada/50 bg-pericia-treinada/10 text-pericia-treinada"
                              : "border-border bg-background text-muted-foreground hover:bg-muted"
                          )}
                        >
                          {escolhida ? (
                            <Check aria-hidden="true" className="h-4 w-4 shrink-0 text-accent" />
                          ) : null}
                          <span className="flex-1">{pericia.nome}</span>
                          {bloqueio ? (
                            <span className="text-[10px] uppercase tracking-wide">{bloqueio}</span>
                          ) : null}
                        </button>
                      </li>
                    );
                  })}
                </ul>
                {bloqueadasLivres.length > 0 ? (
                  <p className="mt-1.5 text-[11px] leading-snug text-muted-foreground">
                    Perícias já ocupadas (Origem, automáticas ou grupos) não podem ser repetidas:
                    cada perícia ocupa um único slot.
                  </p>
                ) : null}
              </div>
            </div>
          </Cartao>

          {grauLiberadoParaNex("veterano", rascunho.nex) ? (
            <AvisoEstado variante="info" titulo="Graus de treinamento disponíveis">
              Com NEX {rascunho.nex}% você já pode promover perícias para{" "}
              <strong className="text-foreground">Veterano (+10)</strong> dentro da ficha.
              {grauLiberadoParaNex("expert", rascunho.nex)
                ? " Expert (+15) também está liberado."
                : ` Expert (+15) é liberado a partir de NEX ${nexMinimoGrau("expert")}%.`}
            </AvisoEstado>
          ) : (
            <AvisoEstado variante="info" titulo="Promoção de perícias">
              Veterano (+10) é liberado a partir de NEX {nexMinimoGrau("veterano")}%; Expert (+15)
              a partir de NEX {nexMinimoGrau("expert")}%. A promoção é feita na ficha aberta.
            </AvisoEstado>
          )}

          {validacao.valido ? (
            <AvisoEstado variante="sucesso" titulo="Classe completa">
              Grupos e escolhas livres preenchidos corretamente.
            </AvisoEstado>
          ) : (
            <AvisoEstado variante="alerta" titulo="Faltam escolhas desta etapa">
              <ul className="list-disc space-y-1 pl-4">
                {validacao.erros.map((erro) => (
                  <li key={erro}>{erro}</li>
                ))}
              </ul>
            </AvisoEstado>
          )}
        </div>

        <div className="space-y-3">
          <CartaoDerivados rascunho={rascunho} />
          <Cartao espacamento="compacto" className="text-xs leading-relaxed text-muted-foreground">
            <p className="flex items-center gap-1">
              <Minus aria-hidden="true" className="h-3 w-3" /> Os valores acima já incluem a
              penalidade de Transcender e são regravados por <code>recalcularFicha</code> ao salvar.
            </p>
            <p className="mt-2 flex items-center gap-1">
              <Plus aria-hidden="true" className="h-3 w-3" /> Patente, Prestígio e categoria ficam
              livres para edição na próxima etapa.
            </p>
          </Cartao>
        </div>
      </div>

      <BotaoLembrete />
    </div>
  );
}

/** Lembrete discreto sobre a origem das regras aplicadas. */
function BotaoLembrete() {
  return (
    <p className="text-[11px] leading-relaxed text-muted-foreground">
      Todos os números desta etapa vêm de <code>src/lib/regras/</code> (motor puro). O Wizard não
      reimplementa fórmulas: ele apenas envia os dados e exibe o resultado.
    </p>
  );
}
