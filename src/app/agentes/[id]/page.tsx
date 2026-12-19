"use client";

/**
 * Prévia da ficha salva (rota `/agentes/[id]`).
 *
 * Carrega a ficha do IndexedDB pelo `id` via `fichaStore` e mostra um resumo
 * legível. A edição interativa completa e o Roll Drawer chegam na próxima
 * etapa; esta tela garante que criar → abrir funcione sem 404.
 *
 * Os derivados vêm de `calcularResumoDerivados` (motor puro).
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Download } from "lucide-react";

import { BarraVital } from "@/components/ficha/BarraVital";
import { AvisoEstado, Badge, Botao, Cartao } from "@/components/ui/controles";
import { ATRIBUTOS } from "@/lib/dados/atributos";
import { CLASSES_POR_CHAVE } from "@/lib/dados/classes";
import type { EstadoCarga } from "@/lib/edicoes/registro";
import { GRAUS_TREINAMENTO } from "@/lib/dados/nex";
import { PERICIAS_POR_CHAVE } from "@/lib/dados/pericias";
import { baixarFichaJson } from "@/lib/db/exportar";
import { calcularResumoDerivados } from "@/lib/regras/motor";
import { bonusGrauTreinamento } from "@/lib/regras/teste";
import { useFichaStore } from "@/store/fichaStore";

type Situacao = "carregando" | "pronta" | "ausente";

const ROTULO_CARGA: Record<EstadoCarga, string> = {
  normal: "Normal",
  sobrecarga: "Sobrecarga",
  excedido: "Excedido",
};

export default function PaginaAgentePorId() {
  const parametros = useParams<{ id: string | string[] }>();
  const id = Array.isArray(parametros.id) ? parametros.id[0] : parametros.id;

  const ficha = useFichaStore((estado) => estado.ficha);
  const carregarFicha = useFichaStore((estado) => estado.carregarFicha);
  const limparFicha = useFichaStore((estado) => estado.limparFicha);
  const erroStore = useFichaStore((estado) => estado.erro);

  const [situacao, setSituacao] = useState<Situacao>("carregando");
  const [erroExportacao, setErroExportacao] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    setSituacao("carregando");

    void carregarFicha(id).then((resultado) => {
      if (!ativo) return;
      setSituacao(resultado ? "pronta" : "ausente");
    });

    return () => {
      ativo = false;
      limparFicha();
    };
  }, [id, carregarFicha, limparFicha]);

  const exportar = () => {
    if (!ficha) return;
    try {
      baixarFichaJson(ficha);
      setErroExportacao(null);
    } catch (causa) {
      setErroExportacao(causa instanceof Error ? causa.message : String(causa));
    }
  };

  if (situacao === "carregando") {
    return (
      <div className="mx-auto w-full max-w-4xl px-4 py-16 text-center">
        <p role="status" className="text-sm text-muted-foreground">
          Carregando ficha do banco local…
        </p>
      </div>
    );
  }

  if (situacao === "ausente" || !ficha) {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-16">
        <Cartao titulo="Ficha não encontrada" descricao={`Nenhuma ficha local com o id "${id}".`}>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Ela pode ter sido excluída ou o link pertence a outro navegador. As fichas da Fase 1
            ficam apenas no IndexedDB deste dispositivo.
          </p>
          {erroStore ? (
            <p className="mt-3 text-xs text-muted-foreground">Detalhe: {erroStore}</p>
          ) : null}
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              href="/agentes"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <ArrowLeft aria-hidden="true" className="h-4 w-4" />
              Voltar para Agentes
            </Link>
            <Link
              href="/agentes/novo"
              className="inline-flex h-10 items-center rounded-lg border border-border px-4 text-sm text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Criar novo agente
            </Link>
          </div>
        </Cartao>
      </div>
    );
  }

  const classe = CLASSES_POR_CHAVE[ficha.classe];
  const derivados = calcularResumoDerivados(ficha);
  const entradasPericias = Object.entries(ficha.pericias).filter(
    ([, dados]) => dados.grau !== "destreinado"
  );

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/agentes"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft aria-hidden="true" className="h-4 w-4" />
          Voltar para Agentes
        </Link>
        <Botao variante="contorno" tamanho="sm" onClick={exportar}>
          <Download aria-hidden="true" className="h-3.5 w-3.5" />
          Exportar JSON
        </Botao>
      </div>

      {erroExportacao ? (
        <div className="mb-4">
          <AvisoEstado variante="erro" titulo="Não foi possível exportar">
            {erroExportacao}
          </AvisoEstado>
        </div>
      ) : null}

      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start">
        {ficha.avatarUrl ? (
          <img
            src={ficha.avatarUrl}
            alt={`Avatar de ${ficha.nome}`}
            className="h-20 w-20 shrink-0 rounded-full border border-border object-cover"
          />
        ) : (
          <span
            aria-hidden="true"
            className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border border-border bg-muted text-lg font-semibold text-muted-foreground"
          >
            {ficha.nome
              .trim()
              .split(/\s+/)
              .slice(0, 2)
              .map((parte) => parte.charAt(0).toUpperCase())
              .join("") || "AG"}
          </span>
        )}

        <div className="min-w-0 space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">{ficha.nome}</h1>
          <p className="text-sm text-muted-foreground">
            {classe.rotulo}
            {ficha.subclasse ? ` · ${ficha.subclasse}` : ""}
            {ficha.origem.trim().length > 0 ? ` · Origem: ${ficha.origem}` : ""}
          </p>
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variante="destaque">NEX {ficha.progressao.nex}%</Badge>
            <Badge variante="neutro">Patente: {ficha.patente}</Badge>
            <Badge variante="neutro">Prestígio {ficha.prestigio}</Badge>
            {ficha.jogador.trim().length > 0 ? (
              <Badge variante="neutro">Jogador: {ficha.jogador}</Badge>
            ) : null}
          </div>
        </div>
      </header>

      <div className="mb-6">
        <AvisoEstado variante="info" titulo="Prévia de leitura">
          Esta é uma visualização dos dados salvos. A edição interativa completa (perícias, vitais,
          inventário) e o Roll Drawer serão ativados na próxima etapa da Fase 1.
        </AvisoEstado>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Cartao titulo="Recursos vitais" espacamento="compacto">
          <div className="space-y-3">
            <BarraVital
              rotulo="PV"
              atual={ficha.vitais.pv.atual}
              maximo={ficha.vitais.pv.max}
              temporario={ficha.vitais.pv.temporario}
              variante="pv"
            />
            <BarraVital
              rotulo="PE"
              atual={ficha.vitais.pe.atual}
              maximo={ficha.vitais.pe.max}
              temporario={ficha.vitais.pe.temporario}
              variante="pe"
            />
            <BarraVital
              rotulo="Sanidade"
              atual={ficha.vitais.sanidade.atual}
              maximo={ficha.vitais.sanidade.max}
              temporario={ficha.vitais.sanidade.temporario}
              variante="sanidade"
            />
          </div>
          {ficha.progressao.niveisTranscender.length > 0 ? (
            <p className="mt-3 text-[11px] leading-snug text-muted-foreground">
              Transcender: {ficha.progressao.niveisTranscender.map((n) => `${n}%`).join(", ")} —
              desconto de {classe.penalidadeTranscender} de Sanidade por nível (aplicado no máximo).
            </p>
          ) : null}
        </Cartao>

        <Cartao titulo="Derivados" espacamento="compacto">
          <dl className="grid grid-cols-2 gap-2">
            <Item rotulo="Defesa" valor={String(derivados.defesa)} />
            <Item rotulo="DT de Rituais" valor={String(derivados.dtRitual)} />
            <Item
              rotulo="Deslocamento"
              valor={`${derivados.deslocamento.metros} m · ${derivados.deslocamento.quadrados} q`}
            />
            <Item
              rotulo="Carga"
              valor={`${derivados.carga.usado}/${derivados.carga.espacosMax}`}
              descricao={ROTULO_CARGA[derivados.carga.estado]}
            />
            <Item rotulo="Limite de PE/turno" valor={String(ficha.progressao.limitePePorTurno)} />
            <Item rotulo="Passo / G" valor={`${ficha.progressao.passo} / ${ficha.progressao.g}`} />
          </dl>
        </Cartao>

        <Cartao titulo="Atributos" espacamento="compacto">
          <dl className="grid grid-cols-5 gap-2">
            {ATRIBUTOS.map(({ chave, rotulo }) => (
              <div
                key={chave}
                className="rounded-lg border border-border bg-background p-2 text-center"
              >
                <dt className="text-[10px] uppercase tracking-wide text-muted-foreground">
                  {rotulo.slice(0, 3)}
                </dt>
                <dd className="text-lg font-semibold tabular-nums">{ficha.atributos[chave]}</dd>
              </div>
            ))}
          </dl>
        </Cartao>

        <Cartao
          titulo={`Perícias treinadas (${entradasPericias.length})`}
          espacamento="compacto"
        >
          {entradasPericias.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhuma perícia treinada registrada.</p>
          ) : (
            <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
              {entradasPericias.map(([chave, dados]) => {
                const definicao = PERICIAS_POR_CHAVE[chave as keyof typeof PERICIAS_POR_CHAVE];
                const grau = GRAUS_TREINAMENTO.find((item) => item.chave === dados.grau);
                return (
                  <li
                    key={chave}
                    className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background px-2 py-1 text-sm"
                  >
                    <span className="truncate">{definicao?.nome ?? chave}</span>
                    <span className="shrink-0 text-[11px] text-muted-foreground">
                      {grau?.rotulo ?? dados.grau} (+{bonusGrauTreinamento(dados.grau)})
                      {dados.bonus !== 0 ? ` · extra ${dados.bonus}` : ""}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Cartao>

        {ficha.habilidades.length > 0 ? (
          <Cartao titulo="Habilidades" espacamento="compacto">
            <ul className="space-y-2">
              {ficha.habilidades.map((habilidade) => (
                <li key={habilidade.id} className="rounded-lg border border-border bg-background p-2">
                  <p className="text-sm font-medium">
                    {habilidade.nome}
                    {habilidade.custo !== null ? (
                      <span className="ml-2 text-[11px] text-muted-foreground">
                        custo {habilidade.custo} PE
                      </span>
                    ) : null}
                  </p>
                  {habilidade.descricao.trim().length > 0 ? (
                    <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-muted-foreground">
                      {habilidade.descricao}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          </Cartao>
        ) : null}

        <Cartao titulo="Notas" espacamento="compacto">
          {ficha.notas.trim().length > 0 ? (
            <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
              {ficha.notas}
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">Sem notas registradas.</p>
          )}
        </Cartao>
      </div>
    </div>
  );
}

/** Item de derivado em formato rótulo/valor. */
function Item({
  rotulo,
  valor,
  descricao,
}: {
  rotulo: string;
  valor: string;
  descricao?: string;
}) {
  return (
    <div className="rounded-lg border border-border bg-background p-2.5">
      <dt className="text-[11px] uppercase tracking-wide text-muted-foreground">{rotulo}</dt>
      <dd className="mt-0.5 text-lg font-semibold tabular-nums text-foreground">{valor}</dd>
      {descricao ? (
        <p className="text-[11px] text-muted-foreground">{descricao}</p>
      ) : null}
    </div>
  );
}
