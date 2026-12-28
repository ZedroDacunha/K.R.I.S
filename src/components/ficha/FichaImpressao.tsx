"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";

import { TextoComDados } from "@/components/ficha/TextoComDados";
import { CLASSES_POR_CHAVE } from "@/lib/dados/classes";
import {
  categoriaComFavorita,
  reducaoDaArmaFavorita,
  rotuloReducao,
} from "@/lib/regras/armaFavorita";
import { creditoDaPatente, patentePorNome } from "@/lib/regras/patentes";
import { rotuloDaTrilha } from "@/lib/regras/trilhas";
import { ATRIBUTOS } from "@/lib/dados/atributos";
import { calcularResumoDerivados, recalcularFicha } from "@/lib/regras/motor";
import { rotuloAfinidade } from "@/lib/regras/afinidade";
import { lerEstadoSanidade, LIMITE_RODADAS_ENLOUQUECENDO } from "@/lib/regras/sanidade";
import { resumirVitaisImpressao, montarLinhasPericiasImpressao, formatarSinalNumero, formatarParadaAtributo } from "@/lib/ficha/resumoImpressao";
import type { Ficha } from "@/schemas/ficha";
import type { RegrasOpcionais } from "@/lib/regras/opcionais";

interface PropsFichaImpressao {
  ficha: Ficha;
  /** Variantes de mesa efetivas desta ficha; a impressão segue a mesma regra da tela. */
  regrasOpcionais?: Partial<RegrasOpcionais>;
}

const FORMATADOR = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });

function numero(valor: number): string {
  return FORMATADOR.format(valor);
}

function avatarSeguro(valor: string | null): boolean {
  if (!valor) return false;
  return /^https?:\/\//i.test(valor) ||
    /^data:image\/(?:png|jpeg|webp);base64,[a-z0-9+/]+=*$/i.test(valor);
}

function CartaoImpressao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="area-impressao-cartao break-inside-avoid rounded-lg border border-gray-300 p-2.5">
      <h2 className="mb-2 border-b border-gray-300 pb-1 text-xs font-bold uppercase tracking-wide">{titulo}</h2>
      {children}
    </section>
  );
}

export function FichaImpressao({ ficha, regrasOpcionais }: PropsFichaImpressao) {
  const fichaRecalculada = recalcularFicha(ficha);
  const derivados = calcularResumoDerivados(fichaRecalculada, regrasOpcionais);
  const vitais = resumirVitaisImpressao(fichaRecalculada);
  const pericias = montarLinhasPericiasImpressao(fichaRecalculada, regrasOpcionais);
  const classe = CLASSES_POR_CHAVE[fichaRecalculada.classe];
  const [dataGeracao, definirDataGeracao] = useState<string>("");
  useEffect(() => {
    definirDataGeracao(new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(new Date()));
  }, []);
  const transcender = fichaRecalculada.progressao.niveisTranscender;
  const afinidade = rotuloAfinidade(fichaRecalculada.progressao);
  const estadoSanidade = lerEstadoSanidade(
    fichaRecalculada.condicoes,
    fichaRecalculada.vitais.sanidade.atual,
    vitais.sanidade.maxEfetivo
  );
  const estadosSanidade = [
    estadoSanidade.perturbado ? "Perturbado" : null,
    estadoSanidade.enlouquecendo
      ? `Enlouquecendo ${estadoSanidade.rodadasEnlouquecendo}/${LIMITE_RODADAS_ENLOUQUECENDO}`
      : null,
    estadoSanidade.estabilizado ? "Enlouquecimento estabilizado" : null,
    estadoSanidade.insano ? "Insano" : null,
  ].filter((item): item is string => Boolean(item));

  // Patente: crédito só existe quando o nome escrito é um dos da Tabela 3.1.
  const patenteDaTabela = patentePorNome(fichaRecalculada.patente);

  // Arma favorita: a categoria impressa é a efetiva (reduzida pela trilha).
  const reducaoFavorita = reducaoDaArmaFavorita(
    fichaRecalculada.classe,
    fichaRecalculada.trilhaId,
    fichaRecalculada.progressao.nex
  );

  return (
    <article className="area-impressao hidden print:block mx-auto w-full max-w-none space-y-3 text-[10px] leading-snug text-gray-900">
      <header className="area-impressao-cartao break-inside-avoid flex items-start gap-3 border-b-2 border-gray-800 pb-3">
        {avatarSeguro(fichaRecalculada.avatarUrl) ? (
          <img src={fichaRecalculada.avatarUrl!} alt={`Avatar de ${fichaRecalculada.nome}`} className="h-20 w-20 rounded border border-gray-400 object-cover" />
        ) : null}
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-bold">{fichaRecalculada.nome}</h1>
          <p className="mt-1 text-xs">
            {fichaRecalculada.jogador ? `Jogador: ${fichaRecalculada.jogador} · ` : ""}
            {classe.rotulo}
            {rotuloDaTrilha(fichaRecalculada) ? ` · ${rotuloDaTrilha(fichaRecalculada)}` : ""}
            {fichaRecalculada.origem ? ` · Origem: ${fichaRecalculada.origem}` : ""}
          </p>
          <p className="mt-1">
            Patente: {fichaRecalculada.patente} · Prestígio: {fichaRecalculada.prestigio}
            {patenteDaTabela
              ? ` · Crédito: ${creditoDaPatente(patenteDaTabela).rotulo}`
              : ""}{" "}
            ·
            NEX {fichaRecalculada.progressao.nex}% · Passo {fichaRecalculada.progressao.passo} · G {fichaRecalculada.progressao.g}
          </p>
          {fichaRecalculada.referenciaPagina ? <p>Referência: {fichaRecalculada.referenciaPagina}</p> : null}
        </div>
      </header>

      <div className="grid grid-cols-1 gap-2 md:grid-cols-2 print:block">
        <CartaoImpressao titulo="Atributos">
          <div className="grid grid-cols-5 gap-1 text-center print:grid-cols-5">
            {ATRIBUTOS.map((atributo) => (
              <div key={atributo.chave} className="rounded border border-gray-300 p-1">
                <div className="font-bold">{atributo.chave.toUpperCase()}</div>
                <div className="text-base font-bold">{fichaRecalculada.atributos[atributo.chave]}</div>
                <div>{formatarParadaAtributo(fichaRecalculada.atributos[atributo.chave])}</div>
              </div>
            ))}
          </div>
        </CartaoImpressao>
        <CartaoImpressao titulo="Recursos vitais">
          <div className="grid grid-cols-3 gap-2 print:grid-cols-3">
            {(["pv", "pe", "sanidade"] as const).map((chave) => {
              const vital = vitais[chave];
              const rotulo = chave === "pv" ? "PV" : chave === "pe" ? "PE" : "Sanidade";
              return (
                <div key={chave} className="rounded border border-gray-300 p-1.5">
                  <strong>{rotulo}</strong>
                  <div className="text-sm font-bold">{vital.atual} / {vital.maxEfetivo}</div>
                  {vital.temporario > 0 ? <div>+{vital.temporario} temporário</div> : null}
                  {vital.sobrescrito ? <div className="font-semibold">Máximo sobrescrito</div> : null}
                </div>
              );
            })}
          </div>
          <p className="mt-1">
            <strong>Estado mental:</strong>{" "}
            {estadosSanidade.length > 0 ? estadosSanidade.join(" · ") : "sem estados ativos"}
          </p>
        </CartaoImpressao>
      </div>

      <CartaoImpressao titulo="Derivados">
        <div className="grid grid-cols-2 gap-x-4 gap-y-1 md:grid-cols-5 print:block">
          <p><strong>Defesa:</strong> {derivados.defesa}</p>
          <p><strong>Deslocamento:</strong> {numero(derivados.deslocamento.metros)} m / {numero(derivados.deslocamento.quadrados)} q</p>
          <p><strong>Limite PE/turno:</strong> {fichaRecalculada.progressao.limitePePorTurno}</p>
          <p><strong>DT de Rituais:</strong> {derivados.dtRitual}</p>
          <p><strong>Carga:</strong> {numero(derivados.carga.usado)} / {numero(derivados.carga.espacosMax)} ({derivados.carga.estado})</p>
        </div>
        {derivados.protecao.equipadas.length > 0 ? (
          <p className="mt-1">
            <strong>Proteção equipada:</strong>{" "}
            {derivados.protecao.equipadas
              .map(
                (entrada) =>
                  `${entrada.nome} (+${entrada.derivada.defesa} Defesa${
                    entrada.derivada.rd > 0 ? `, RD ${entrada.derivada.rd}` : ""
                  })`
              )
              .join(" · ")}
          </p>
        ) : null}
        {transcender.length > 0 ? (
          <p className="mt-1"><strong>Níveis de Transcender registrados:</strong> {transcender.map((nivel) => `${nivel}%`).join(", ")}</p>
        ) : null}
        {afinidade ? (
          <p className="mt-1"><strong>Afinidade:</strong> {afinidade}</p>
        ) : null}
      </CartaoImpressao>

      <CartaoImpressao titulo="Perícias">
        <div className="grid grid-cols-2 gap-x-3 gap-y-1 md:grid-cols-3 print:grid-cols-2">
          {pericias.map((pericia) => (
            <div key={pericia.chave} className="flex items-baseline justify-between gap-2 border-b border-gray-200 py-0.5">
              <span className="min-w-0">{pericia.nome}{pericia.somenteTreinada ? "*" : ""}{pericia.atributoAlterado ? " · Alt." : ""}</span>
              <span className="shrink-0 text-right tabular-nums">
                {pericia.atributoEfetivo.toUpperCase()} {fichaRecalculada.atributos[pericia.atributoEfetivo]} · {pericia.rotuloGrau} · {formatarSinalNumero(
                  pericia.bonusTotal + pericia.penalidadeCarga + pericia.penalidadeKit
                )}
                {pericia.penalidadeCarga !== 0 ? " (carga)" : ""}
                {pericia.bonusItens !== 0 ? " (itens)" : ""}
                {pericia.penalidadeKit !== 0 ? " (sem kit)" : ""} · {pericia.parada}
              </span>
            </div>
          ))}
        </div>
        <p className="mt-1 text-[9px]">* Perícia somente treinada. Alt. = atributo efetivo alterado.</p>
      </CartaoImpressao>

      <CartaoImpressao titulo="Ataques">
        {fichaRecalculada.ataques.length > 0 ? (
          <table className="w-full border-collapse text-left">
            <thead><tr>{["Nome", "Dano", "Crítico", "Alcance", "Observação"].map((item) => <th key={item} className="border border-gray-300 p-1">{item}</th>)}</tr></thead>
            <tbody>{fichaRecalculada.ataques.map((ataque) => (
              <tr key={ataque.id}>
                <td className="border border-gray-300 p-1">{ataque.nome}</td>
                <td className="border border-gray-300 p-1">{ataque.dano}</td>
                <td className="border border-gray-300 p-1">{ataque.critico}{ataque.multiplicadorCritico > 2 ? ` / x${ataque.multiplicadorCritico}` : ""}</td>
                <td className="border border-gray-300 p-1">{ataque.alcance}</td>
                <td className="border border-gray-300 p-1">{ataque.observacao}</td>
              </tr>
            ))}</tbody>
          </table>
        ) : <p>Nenhum ataque cadastrado.</p>}
      </CartaoImpressao>

      <CartaoImpressao titulo="Habilidades & Poderes">
        {fichaRecalculada.habilidades.length > 0 ? (
          <ul className="space-y-1">{fichaRecalculada.habilidades.map((habilidade) => (
            <li key={habilidade.id} className="break-inside-avoid">
              <strong>{habilidade.nome}</strong>
              {habilidade.custo !== null ? ` · Custo: ${habilidade.custo} PE` : ""}
              {habilidade.referenciaPagina ? ` · Ref.: ${habilidade.referenciaPagina}` : ""}
              {habilidade.descricao ? <p><TextoComDados texto={habilidade.descricao} /></p> : null}
            </li>
          ))}</ul>
        ) : <p>Nenhuma habilidade cadastrada.</p>}
      </CartaoImpressao>

      <CartaoImpressao titulo="Rituais">
        {fichaRecalculada.rituais.length > 0 ? (
          <ul className="space-y-1">{fichaRecalculada.rituais.map((ritual) => (
            <li key={ritual.id} className="break-inside-avoid">
              <strong>{ritual.nome}</strong> · {ritual.elemento} · {ritual.custoPe} PE
              {ritual.referenciaPagina ? ` · Ref.: ${ritual.referenciaPagina}` : ""}
              {ritual.descricao ? <p>{ritual.descricao}</p> : null}
            </li>
          ))}</ul>
        ) : <p>Nenhum ritual cadastrado.</p>}
      </CartaoImpressao>

      <CartaoImpressao titulo="Inventário">
        {fichaRecalculada.inventario.itens.length > 0 ? (
          <table className="w-full border-collapse text-left">
            <thead><tr>{["Item", "Espaços", "Categoria", "Observação"].map((item) => <th key={item} className="border border-gray-300 p-1">{item}</th>)}</tr></thead>
            <tbody>{fichaRecalculada.inventario.itens.map((item) => (
              <tr key={item.id}>
                <td className="border border-gray-300 p-1">{item.nome}</td>
                <td className="border border-gray-300 p-1">{numero(item.espacos)}</td>
                <td className="border border-gray-300 p-1">
                  {(() => {
                    const favorita = item.arma?.favorita === true;
                    const lida = categoriaComFavorita(item.categoria, reducaoFavorita, favorita);
                    return (
                      <>
                        {lida.efetiva || "—"}
                        {lida.mudou ? ` (${rotuloReducao(lida.reducao)} por A Favorita)` : ""}
                      </>
                    );
                  })()}
                </td>
                <td className="border border-gray-300 p-1">{item.observacao}</td>
              </tr>
            ))}</tbody>
          </table>
        ) : <p>Nenhum item cadastrado.</p>}
        {fichaRecalculada.inventario.nota ? <p className="mt-2"><strong>Nota da mochila:</strong> {fichaRecalculada.inventario.nota}</p> : null}
      </CartaoImpressao>

      {fichaRecalculada.condicoes.length > 0 || fichaRecalculada.notas.trim() ? (
        <CartaoImpressao titulo="Condições ativas e notas">
          {fichaRecalculada.condicoes.length > 0 ? (
            <ul className="list-disc pl-4">{fichaRecalculada.condicoes.map((condicao) => (
              <li key={condicao.id}><strong>{condicao.nome}</strong>{condicao.duracao ? ` · ${condicao.duracao}` : ""}{condicao.descricao ? ` — ${condicao.descricao}` : ""}</li>
            ))}</ul>
          ) : null}
          {fichaRecalculada.notas.trim() ? <p className="mt-2 whitespace-pre-wrap">{fichaRecalculada.notas}</p> : null}
        </CartaoImpressao>
      ) : (
        <div className="break-inside-avoid rounded border border-gray-300 p-2">
          <p className="font-semibold">Anotações</p>
          <div className="mt-5 border-b border-gray-300" />
          <div className="mt-5 border-b border-gray-300" />
        </div>
      )}

      <footer className="mt-3 border-t border-gray-300 pt-2 text-[8px] text-gray-600">
        <p>Gerado em {dataGeracao}.</p>
        <p>K.R.I.S. — Projeto de fã não oficial, gratuito e sem monetização. Contém material gerado/assistido por IA.</p>
      </footer>
    </article>
  );
}
