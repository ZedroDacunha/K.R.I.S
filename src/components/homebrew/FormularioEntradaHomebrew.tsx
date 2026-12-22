"use client";

/**
 * Formulário de uma entrada do pacote Homebrew (origem, habilidade, ritual ou
 * item). Cada tipo tem os seus campos, sempre com textos do próprio usuário —
 * o app nunca embute conteúdo oficial.
 *
 * Validação local mínima (nome obrigatório, números inteiros ≥ 0, espaços
 * decimais) antes de devolver a entrada pronta; a validação final é do
 * `pacoteHomebrewSchema` na hora de gravar.
 *
 * Apenas tokens CSS; sem radix/shadcn.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useId, useState } from "react";

import { CampoNumeroFicha } from "@/components/ficha/CampoNumeroFicha";
import {
  AreaTexto,
  AvisoEstado,
  Botao,
  CampoTexto,
  SelectCampo,
} from "@/components/ui/controles";
import { gerarIdentificadorUnico } from "@/lib/db/fichas";
import { ELEMENTOS_PACOTE, ROTULO_ENTRADA_SINGULAR } from "@/lib/homebrew/pacotes";
import type { TipoEntrada } from "@/lib/homebrew/pacotes";
import type {
  HabilidadeHomebrew,
  ItemHomebrew,
  OrigemHomebrew,
  RitualHomebrew,
} from "@/schemas/homebrew";

export interface PropsFormularioEntradaHomebrew {
  tipo: TipoEntrada;
  /** Entrada em edição (`null`/ausente = nova). */
  inicial?: OrigemHomebrew | HabilidadeHomebrew | RitualHomebrew | ItemHomebrew | null;
  onSalvar: (entrada: OrigemHomebrew | HabilidadeHomebrew | RitualHomebrew | ItemHomebrew) => void;
  onCancelar: () => void;
}

/** Converte "0,5" / "0.5" em número; devolve `null` quando inválido. */
function lerDecimal(texto: string): number | null {
  const normalizado = texto.trim().replace(",", ".");
  if (normalizado.length === 0) return null;
  const numero = Number(normalizado);
  if (!Number.isFinite(numero) || numero < 0) return null;
  return Math.round(numero * 1000) / 1000;
}

/** Rodapé comum dos formulários (cancelar/salvar). */
function AcoesFormulario({ rotuloSalvar, onCancelar }: { rotuloSalvar: string; onCancelar: () => void }) {
  return (
    <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
      <Botao variante="contorno" tamanho="sm" onClick={onCancelar}>
        Cancelar
      </Botao>
      <Botao type="submit" tamanho="sm">
        {rotuloSalvar}
      </Botao>
    </div>
  );
}

/** Casca visual do formulário (título curto + borda). */
function CascaFormulario({ titulo, children, onSubmit }: { titulo: string; children: React.ReactNode; onSubmit: () => void }) {
  return (
    <form
      onSubmit={(evento) => {
        evento.preventDefault();
        onSubmit();
      }}
      className="space-y-3 rounded-lg border border-border bg-background p-3"
    >
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{titulo}</h3>
      {children}
    </form>
  );
}

// ---------------------------------------------------------------------------
// Origem
// ---------------------------------------------------------------------------

function FormOrigem({
  inicial,
  onSalvar,
  onCancelar,
}: {
  inicial?: OrigemHomebrew | null;
  onSalvar: (entrada: OrigemHomebrew) => void;
  onCancelar: () => void;
}) {
  const idBase = useId();
  const [nome, setNome] = useState(inicial?.nome ?? "");
  const [descricao, setDescricao] = useState(inicial?.descricao ?? "");
  const [referencia, setReferencia] = useState(inicial?.referenciaPagina ?? "");
  const [erro, setErro] = useState<string | null>(null);

  const salvar = () => {
    const nomeLimpo = nome.trim();
    if (nomeLimpo.length === 0) {
      setErro("Informe o nome da origem.");
      return;
    }
    const ref = referencia.trim();
    onSalvar({
      id: inicial?.id ?? gerarIdentificadorUnico(),
      nome: nomeLimpo,
      descricao,
      ...(ref.length > 0 ? { referenciaPagina: ref } : {}),
    });
  };

  return (
    <CascaFormulario titulo={inicial ? "Editar origem" : "Nova origem"} onSubmit={salvar}>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <CampoTexto
          id={`${idBase}-nome`}
          rotulo="Nome"
          obrigatorio
          value={nome}
          onChange={(evento) => setNome(evento.target.value)}
        />
        <CampoTexto
          id={`${idBase}-referencia`}
          rotulo="Referência de página (opcional)"
          value={referencia}
          onChange={(evento) => setReferencia(evento.target.value)}
        />
        <div className="sm:col-span-2">
          <AreaTexto
            id={`${idBase}-descricao`}
            rotulo="Descrição"
            linhas={3}
            placeholder="Texto seu…"
            value={descricao}
            onChange={(evento) => setDescricao(evento.target.value)}
          />
        </div>
      </div>
      {erro ? (
        <AvisoEstado variante="erro" titulo="Verifique os dados">
          {erro}
        </AvisoEstado>
      ) : null}
      <AcoesFormulario rotuloSalvar={inicial ? "Salvar alterações" : "Adicionar origem"} onCancelar={onCancelar} />
    </CascaFormulario>
  );
}

// ---------------------------------------------------------------------------
// Habilidade
// ---------------------------------------------------------------------------

function FormHabilidade({
  inicial,
  onSalvar,
  onCancelar,
}: {
  inicial?: HabilidadeHomebrew | null;
  onSalvar: (entrada: HabilidadeHomebrew) => void;
  onCancelar: () => void;
}) {
  const idBase = useId();
  const [nome, setNome] = useState(inicial?.nome ?? "");
  const [descricao, setDescricao] = useState(inicial?.descricao ?? "");
  const [comCusto, setComCusto] = useState(inicial?.custo !== null && inicial?.custo !== undefined);
  const [custo, setCusto] = useState(inicial?.custo ?? 0);
  const [referencia, setReferencia] = useState(inicial?.referenciaPagina ?? "");
  const [erro, setErro] = useState<string | null>(null);

  const salvar = () => {
    const nomeLimpo = nome.trim();
    if (nomeLimpo.length === 0) {
      setErro("Informe o nome da habilidade.");
      return;
    }
    const ref = referencia.trim();
    onSalvar({
      id: inicial?.id ?? gerarIdentificadorUnico(),
      nome: nomeLimpo,
      descricao,
      custo: comCusto ? custo : null,
      ...(ref.length > 0 ? { referenciaPagina: ref } : {}),
    });
  };

  return (
    <CascaFormulario titulo={inicial ? "Editar habilidade" : "Nova habilidade"} onSubmit={salvar}>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <CampoTexto
          id={`${idBase}-nome`}
          rotulo="Nome"
          obrigatorio
          value={nome}
          onChange={(evento) => setNome(evento.target.value)}
        />
        <CampoTexto
          id={`${idBase}-referencia`}
          rotulo="Referência de página (opcional)"
          value={referencia}
          onChange={(evento) => setReferencia(evento.target.value)}
        />
        <div className="flex items-end gap-3">
          <label className="flex min-h-10 items-center gap-2 text-xs text-foreground">
            <input
              type="checkbox"
              className="h-4 w-4 accent-accent"
              checked={comCusto}
              onChange={(evento) => setComCusto(evento.target.checked)}
            />
            Tem custo em PE
          </label>
          {comCusto ? (
            <CampoNumeroFicha
              id={`${idBase}-custo`}
              rotulo="Custo (PE)"
              valor={custo}
              minimo={0}
              maximo={999}
              onValor={(valor) => setCusto(valor)}
              className="w-28"
            />
          ) : null}
        </div>
        <div className="sm:col-span-2">
          <AreaTexto
            id={`${idBase}-descricao`}
            rotulo="Descrição"
            linhas={3}
            value={descricao}
            onChange={(evento) => setDescricao(evento.target.value)}
          />
        </div>
      </div>
      {erro ? (
        <AvisoEstado variante="erro" titulo="Verifique os dados">
          {erro}
        </AvisoEstado>
      ) : null}
      <AcoesFormulario rotuloSalvar={inicial ? "Salvar alterações" : "Adicionar habilidade"} onCancelar={onCancelar} />
    </CascaFormulario>
  );
}

// ---------------------------------------------------------------------------
// Ritual
// ---------------------------------------------------------------------------

function FormRitual({
  inicial,
  onSalvar,
  onCancelar,
}: {
  inicial?: RitualHomebrew | null;
  onSalvar: (entrada: RitualHomebrew) => void;
  onCancelar: () => void;
}) {
  const idBase = useId();
  const [nome, setNome] = useState(inicial?.nome ?? "");
  const [elemento, setElemento] = useState<RitualHomebrew["elemento"]>(inicial?.elemento ?? "generico");
  const [custoPe, setCustoPe] = useState(inicial?.custoPe ?? 0);
  const [descricao, setDescricao] = useState(inicial?.descricao ?? "");
  const [referencia, setReferencia] = useState(inicial?.referenciaPagina ?? "");
  const [erro, setErro] = useState<string | null>(null);

  const salvar = () => {
    const nomeLimpo = nome.trim();
    if (nomeLimpo.length === 0) {
      setErro("Informe o nome do ritual.");
      return;
    }
    const ref = referencia.trim();
    onSalvar({
      id: inicial?.id ?? gerarIdentificadorUnico(),
      nome: nomeLimpo,
      elemento,
      custoPe,
      descricao,
      ...(ref.length > 0 ? { referenciaPagina: ref } : {}),
    });
  };

  return (
    <CascaFormulario titulo={inicial ? "Editar ritual" : "Novo ritual"} onSubmit={salvar}>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <CampoTexto
          id={`${idBase}-nome`}
          rotulo="Nome"
          obrigatorio
          value={nome}
          onChange={(evento) => setNome(evento.target.value)}
        />
        <SelectCampo
          id={`${idBase}-elemento`}
          rotulo="Elemento"
          value={elemento}
          onChange={(evento) => setElemento(evento.target.value as RitualHomebrew["elemento"])}
          opcoes={ELEMENTOS_PACOTE.map((item) => ({ valor: item.valor, rotulo: item.rotulo }))}
        />
        <CampoNumeroFicha
          id={`${idBase}-custo`}
          rotulo="Custo em PE"
          valor={custoPe}
          minimo={0}
          maximo={999}
          onValor={(valor) => setCustoPe(valor)}
        />
        <CampoTexto
          id={`${idBase}-referencia`}
          rotulo="Referência de página (opcional)"
          value={referencia}
          onChange={(evento) => setReferencia(evento.target.value)}
        />
        <div className="sm:col-span-2">
          <AreaTexto
            id={`${idBase}-descricao`}
            rotulo="Descrição"
            linhas={3}
            value={descricao}
            onChange={(evento) => setDescricao(evento.target.value)}
          />
        </div>
      </div>
      {erro ? (
        <AvisoEstado variante="erro" titulo="Verifique os dados">
          {erro}
        </AvisoEstado>
      ) : null}
      <AcoesFormulario rotuloSalvar={inicial ? "Salvar alterações" : "Adicionar ritual"} onCancelar={onCancelar} />
    </CascaFormulario>
  );
}

// ---------------------------------------------------------------------------
// Item
// ---------------------------------------------------------------------------

function FormItem({
  inicial,
  onSalvar,
  onCancelar,
}: {
  inicial?: ItemHomebrew | null;
  onSalvar: (entrada: ItemHomebrew) => void;
  onCancelar: () => void;
}) {
  const idBase = useId();
  const [nome, setNome] = useState(inicial?.nome ?? "");
  const [espacos, setEspacos] = useState(String(inicial?.espacos ?? 1));
  const [categoria, setCategoria] = useState(inicial?.categoria ?? "");
  const [observacao, setObservacao] = useState(inicial?.observacao ?? "");
  const [referencia, setReferencia] = useState(inicial?.referenciaPagina ?? "");
  const [erro, setErro] = useState<string | null>(null);

  const salvar = () => {
    const nomeLimpo = nome.trim();
    if (nomeLimpo.length === 0) {
      setErro("Informe o nome do item.");
      return;
    }
    const espacosNumero = lerDecimal(espacos);
    if (espacosNumero === null) {
      setErro("Os espaços devem ser um número maior ou igual a 0 (ex.: 0, 0.5, 1).");
      return;
    }
    const ref = referencia.trim();
    onSalvar({
      id: inicial?.id ?? gerarIdentificadorUnico(),
      nome: nomeLimpo,
      espacos: espacosNumero,
      categoria,
      observacao,
      ...(ref.length > 0 ? { referenciaPagina: ref } : {}),
    });
  };

  return (
    <CascaFormulario titulo={inicial ? "Editar item" : "Novo item"} onSubmit={salvar}>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <CampoTexto
          id={`${idBase}-nome`}
          rotulo="Nome"
          obrigatorio
          value={nome}
          onChange={(evento) => setNome(evento.target.value)}
        />
        <div className="space-y-1">
          <label
            htmlFor={`${idBase}-espacos`}
            className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground"
          >
            Espaços
          </label>
          <input
            id={`${idBase}-espacos`}
            type="number"
            inputMode="decimal"
            step={0.5}
            min={0}
            value={espacos}
            onChange={(evento) => setEspacos(evento.target.value)}
            className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm tabular-nums text-foreground focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          />
        </div>
        <CampoTexto
          id={`${idBase}-categoria`}
          rotulo="Categoria (opcional)"
          value={categoria}
          onChange={(evento) => setCategoria(evento.target.value)}
        />
        <CampoTexto
          id={`${idBase}-referencia`}
          rotulo="Referência de página (opcional)"
          value={referencia}
          onChange={(evento) => setReferencia(evento.target.value)}
        />
        <div className="sm:col-span-2">
          <AreaTexto
            id={`${idBase}-observacao`}
            rotulo="Observação"
            linhas={2}
            value={observacao}
            onChange={(evento) => setObservacao(evento.target.value)}
          />
        </div>
      </div>
      {erro ? (
        <AvisoEstado variante="erro" titulo="Verifique os dados">
          {erro}
        </AvisoEstado>
      ) : null}
      <AcoesFormulario rotuloSalvar={inicial ? "Salvar alterações" : "Adicionar item"} onCancelar={onCancelar} />
    </CascaFormulario>
  );
}

// ---------------------------------------------------------------------------
// Seleção por tipo
// ---------------------------------------------------------------------------

/** Formulário da entrada conforme a seção do pacote. */
export function FormularioEntradaHomebrew({
  tipo,
  inicial,
  onSalvar,
  onCancelar,
}: PropsFormularioEntradaHomebrew) {
  if (tipo === "origens") {
    return (
      <FormOrigem inicial={inicial as OrigemHomebrew | null | undefined} onSalvar={onSalvar} onCancelar={onCancelar} />
    );
  }
  if (tipo === "habilidades") {
    return (
      <FormHabilidade
        inicial={inicial as HabilidadeHomebrew | null | undefined}
        onSalvar={onSalvar}
        onCancelar={onCancelar}
      />
    );
  }
  if (tipo === "rituais") {
    return (
      <FormRitual inicial={inicial as RitualHomebrew | null | undefined} onSalvar={onSalvar} onCancelar={onCancelar} />
    );
  }
  return (
    <FormItem inicial={inicial as ItemHomebrew | null | undefined} onSalvar={onSalvar} onCancelar={onCancelar} />
  );
}

/** Rótulo do botão que abre o formulário (ex.: "Nova origem"). */
export function rotuloNovaEntrada(tipo: TipoEntrada): string {
  const singular = ROTULO_ENTRADA_SINGULAR[tipo];
  const feminino = tipo === "origens" || tipo === "habilidades";
  return `${feminino ? "Nova" : "Novo"} ${singular}`;
}
