/**
 * Componentes base de interface (sem dependências de radix/shadcn).
 *
 * Regras:
 *  - apenas tokens CSS de `src/app/globals.css` (`bg-card`, `text-accent`,
 *    `border-border`, `ring-ring`…) — nenhuma cor de destaque hardcoded;
 *  - acessíveis: `aria-*`, foco visível com `ring-ring`, rótulos associados;
 *  - sem hooks: podem ser usados por componentes de servidor ou de cliente.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import type {
  ButtonHTMLAttributes,
  HTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  Ref,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";

/** Junta classes condicionais (substituto mínimo de `clsx`). */
export function cn(...entradas: Array<string | false | null | undefined>): string {
  return entradas.filter(Boolean).join(" ");
}

// ---------------------------------------------------------------------------
// Botão
// ---------------------------------------------------------------------------

export type VarianteBotao = "primario" | "secundario" | "contorno" | "fantasma" | "perigo";
export type TamanhoBotao = "sm" | "md" | "lg";

const CLASSES_BASE_BOTAO =
  // Propriedades explícitas (nunca `transition-all`): só o que o hover muda.
  "inline-flex items-center justify-center gap-2 rounded-md font-sans font-medium tracking-[0.01em] " +
  "transition-[transform,background-color,border-color,color,box-shadow,opacity] " +
  "duration-[var(--dur-rapida)] ease-[var(--ease-out-clean)] " +
  "active:scale-[.98] motion-reduce:active:scale-100 " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring " +
  "focus-visible:ring-offset-2 focus-visible:ring-offset-background " +
  "disabled:cursor-not-allowed disabled:opacity-50";

const CLASSES_VARIANTE_BOTAO: Record<VarianteBotao, string> = {
  primario: "btn-tatil bg-accent text-accent-foreground shadow-[0_2px_0_hsl(var(--background)),0_8px_20px_rgb(0_0_0_/_0.35)] hover:bg-accent-hover",
  secundario: "border border-border bg-card-elevated text-foreground hover:border-border-forte hover:bg-muted",
  contorno: "border border-accent/45 bg-transparent text-foreground hover:border-accent hover:bg-accent/10 hover:text-accent",
  fantasma: "bg-transparent text-muted-foreground hover:bg-muted hover:text-foreground",
  // "perigo" usa o token de estado vital (PV) em vez de uma cor fixa.
  perigo: "border border-vital-pv/40 bg-vital-pv/15 text-vital-pv hover:bg-vital-pv/25",
};

const CLASSES_TAMANHO_BOTAO: Record<TamanhoBotao, string> = {
  sm: "h-8 px-3 text-xs",
  md: "h-10 px-4 text-sm",
  lg: "h-12 px-6 text-base",
};

export interface PropsBotao extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** `ref` do elemento (React 19 entrega `ref` como prop comum). */
  ref?: Ref<HTMLButtonElement>;
  variante?: VarianteBotao;
  tamanho?: TamanhoBotao;
  /** Desabilita o botão e mostra o indicador de progresso. */
  carregando?: boolean;
  /** Ocupa toda a largura disponível. */
  larguraTotal?: boolean;
}

/** Botão com variantes e tamanhos do sistema visual do K.R.I.S. */
export function Botao({
  variante = "primario",
  tamanho = "md",
  carregando = false,
  larguraTotal = false,
  className,
  children,
  disabled,
  type = "button",
  ref,
  ...resto
}: PropsBotao) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled === true || carregando}
      aria-busy={carregando || undefined}
      className={cn(
        CLASSES_BASE_BOTAO,
        CLASSES_VARIANTE_BOTAO[variante],
        CLASSES_TAMANHO_BOTAO[tamanho],
        larguraTotal && "w-full",
        className
      )}
      {...resto}
    >
      {carregando ? (
        <span
          aria-hidden="true"
          className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      ) : null}
      {carregando ? <span className="sr-only">Carregando…</span> : null}
      {children}
    </button>
  );
}

// ---------------------------------------------------------------------------
// Cartão
// ---------------------------------------------------------------------------

export interface PropsCartao extends HTMLAttributes<HTMLDivElement> {
  titulo?: ReactNode;
  descricao?: ReactNode;
  /** Ações alinhadas à direita do cabeçalho. */
  acoes?: ReactNode;
  espacamento?: "normal" | "compacto";
}

/** Superfície de conteúdo com cabeçalho opcional. */
export function Cartao({
  titulo,
  descricao,
  acoes,
  espacamento = "normal",
  className,
  children,
  ...resto
}: PropsCartao) {
  const temCabecalho = Boolean(titulo || descricao || acoes);

  return (
    <div
      className={cn(
        "card-interativo rounded-xl border border-border/80 bg-card",
        espacamento === "compacto" ? "p-4" : "p-5 md:p-6",
        className
      )}
      {...resto}
    >
      {temCabecalho ? (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            {titulo ? <h2 className="text-base font-semibold text-foreground">{titulo}</h2> : null}
            {descricao ? (
              <p className="text-sm leading-relaxed text-muted-foreground">{descricao}</p>
            ) : null}
          </div>
          {acoes ? <div className="flex items-center gap-2">{acoes}</div> : null}
        </div>
      ) : null}
      {children}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Campos de formulário
// ---------------------------------------------------------------------------

export const CLASSES_CAMPO =
  "w-full rounded-md border border-border bg-input/70 px-3 py-2 font-sans text-sm text-foreground " +
  "transition-[border-color,background-color,box-shadow] duration-[var(--dur-rapida)] ease-[var(--ease-out-clean)] " +
  "shadow-[inset_0_1px_0_rgb(0_0_0_/_0.25)] " +
  "placeholder:text-muted-foreground/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:border-accent " +
  "focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background " +
  "disabled:cursor-not-allowed disabled:opacity-60";

export const CLASSES_CAMPO_INVALIDO = "border-vital-pv/60 focus-visible:ring-vital-pv";

interface PropsRotuloBase {
  /** `id` do controle — obrigatório para associar o rótulo. */
  id: string;
  /** Texto do rótulo (PT-BR). */
  rotulo: string;
  /** Texto de apoio abaixo do controle. */
  dica?: string;
  /** Mensagem de erro em PT-BR (substitui a dica). */
  erro?: string | null;
  /** Marca o campo como obrigatório (apenas visual/semântico). */
  obrigatorio?: boolean;
}

function Rotulo({
  id,
  rotulo,
  obrigatorio,
}: Pick<PropsRotuloBase, "id" | "rotulo" | "obrigatorio">) {
  return (
    <label htmlFor={id} className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
      {rotulo}
      {obrigatorio ? <span className="ml-1 text-vital-pv">*</span> : null}
    </label>
  );
}

function MensagemApoio({
  id,
  dica,
  erro,
}: Pick<PropsRotuloBase, "id" | "dica" | "erro">) {
  if (erro) {
    return (
      <p id={`${id}-erro`} className="text-xs text-vital-pv">
        {erro}
      </p>
    );
  }
  if (dica) {
    return (
      <p id={`${id}-dica`} className="text-xs text-muted-foreground">
        {dica}
      </p>
    );
  }
  return null;
}

function idsDescritivos(id: string, dica?: string, erro?: string | null): string | undefined {
  if (erro) return `${id}-erro`;
  if (dica) return `${id}-dica`;
  return undefined;
}

export type PropsCampoTexto = Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & PropsRotuloBase;

/** Campo de texto de uma linha, com rótulo, dica e erro acessíveis. */
export function CampoTexto({
  id,
  rotulo,
  dica,
  erro,
  obrigatorio,
  className,
  ...resto
}: PropsCampoTexto) {
  return (
    <div className="space-y-1.5">
      <Rotulo id={id} rotulo={rotulo} obrigatorio={obrigatorio} />
      <input
        id={id}
        aria-invalid={erro ? true : undefined}
        aria-describedby={idsDescritivos(id, dica, erro)}
        aria-required={obrigatorio || undefined}
        className={cn(CLASSES_CAMPO, erro && CLASSES_CAMPO_INVALIDO, className)}
        {...resto}
      />
      <MensagemApoio id={id} dica={dica} erro={erro} />
    </div>
  );
}

export type PropsAreaTexto = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "id"> &
  PropsRotuloBase & {
    /** Altura em linhas (padrão: 4). */
    linhas?: number;
  };

/** Área de texto multilinha (notas, descrições). */
export function AreaTexto({
  id,
  rotulo,
  dica,
  erro,
  obrigatorio,
  linhas = 4,
  className,
  ...resto
}: PropsAreaTexto) {
  return (
    <div className="space-y-1.5">
      <Rotulo id={id} rotulo={rotulo} obrigatorio={obrigatorio} />
      <textarea
        id={id}
        rows={linhas}
        aria-invalid={erro ? true : undefined}
        aria-describedby={idsDescritivos(id, dica, erro)}
        aria-required={obrigatorio || undefined}
        className={cn(CLASSES_CAMPO, "resize-y", erro && CLASSES_CAMPO_INVALIDO, className)}
        {...resto}
      />
      <MensagemApoio id={id} dica={dica} erro={erro} />
    </div>
  );
}

/** Opção de `SelectCampo`. */
export interface OpcaoSelect {
  valor: string;
  rotulo: string;
  desabilitada?: boolean;
}

export type PropsSelectCampo = Omit<SelectHTMLAttributes<HTMLSelectElement>, "id"> &
  PropsRotuloBase & {
    opcoes: readonly OpcaoSelect[];
    /** Texto da opção vazia inicial (omitido quando ausente). */
    placeholder?: string;
  };

/** Lista suspensa com rótulo, dica e erro acessíveis. */
export function SelectCampo({
  id,
  rotulo,
  dica,
  erro,
  obrigatorio,
  opcoes,
  placeholder,
  className,
  ...resto
}: PropsSelectCampo) {
  return (
    <div className="space-y-1.5">
      <Rotulo id={id} rotulo={rotulo} obrigatorio={obrigatorio} />
      <select
        id={id}
        aria-invalid={erro ? true : undefined}
        aria-describedby={idsDescritivos(id, dica, erro)}
        aria-required={obrigatorio || undefined}
        className={cn(CLASSES_CAMPO, "pr-8", erro && CLASSES_CAMPO_INVALIDO, className)}
        {...resto}
      >
        {placeholder ? <option value="">{placeholder}</option> : null}
        {opcoes.map((opcao) => (
          <option key={opcao.valor} value={opcao.valor} disabled={opcao.desabilitada}>
            {opcao.rotulo}
          </option>
        ))}
      </select>
      <MensagemApoio id={id} dica={dica} erro={erro} />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Badge
// ---------------------------------------------------------------------------

export type VarianteBadge = "neutro" | "destaque" | "sucesso" | "alerta" | "erro";

const CLASSES_VARIANTE_BADGE: Record<VarianteBadge, string> = {
  neutro: "border-border bg-muted text-muted-foreground",
  destaque: "border-accent/40 bg-accent/15 text-accent",
  sucesso: "border-accent/40 bg-accent/15 text-accent",
  alerta: "border-estado-sobrecarga/40 bg-estado-sobrecarga/15 text-estado-sobrecarga",
  erro: "border-vital-pv/40 bg-vital-pv/15 text-vital-pv",
};

export interface PropsBadge extends HTMLAttributes<HTMLSpanElement> {
  variante?: VarianteBadge;
}

/** Etiqueta compacta para status, categorias e avisos de "em breve". */
export function Badge({ variante = "neutro", className, children, ...resto }: PropsBadge) {
  return (
    <span
      className={cn(
        // `whitespace-nowrap`: a pílula nunca quebra em duas linhas (o texto
        // encolhia dentro de coluna estreita e deformava o arredondado).
        "inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-sm border border-transparent px-2 py-0.5 font-sans text-[11px] font-medium uppercase tracking-[0.08em]",
        CLASSES_VARIANTE_BADGE[variante],
        className
      )}
      {...resto}
    >
      {children}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Interruptor (switch)
// ---------------------------------------------------------------------------

export interface PropsInterruptor
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onChange" | "role" | "type"> {
  /** Estado atual do switch. */
  ativado: boolean;
  /** Recebe o próximo estado (invertido) ao clicar. */
  onAlternar: (ativado: boolean) => void;
  /** `id` do elemento que rotula o switch (texto visível ao lado). */
  rotuladoPor?: string;
  /** Rótulo acessível quando não há texto visível associado. */
  rotulo?: string;
}

/**
 * Switch acessível com dimensões fechadas: track de 44×24 px (`h-6 w-11`),
 * padding de 2 px (`p-0.5`) e thumb de 20 px (`h-5 w-5`).
 *
 * A conta fecha exata: 44 − 2 − 2 = 40 px de área interna, thumb de 20 px e
 * deslocamento de 20 px (`translate-x-5`) — a bolinha encosta na borda certa
 * sem nunca ultrapassar o trilho, em qualquer navegador e em qualquer zoom.
 */
export function Interruptor({
  ativado,
  onAlternar,
  rotuladoPor,
  rotulo,
  className,
  disabled,
  ...resto
}: PropsInterruptor) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ativado}
      aria-label={rotulo}
      aria-labelledby={rotuladoPor}
      disabled={disabled}
      onClick={() => onAlternar(!ativado)}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full p-0.5",
        "transicao-ui focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        "focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "disabled:cursor-not-allowed disabled:opacity-50",
        ativado ? "bg-accent" : "bg-muted ring-1 ring-inset ring-border",
        className
      )}
      {...resto}
    >
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none block h-5 w-5 rounded-full bg-white shadow-sm " +
            "transition-transform duration-[var(--dur-rapida)] ease-[var(--ease-out-clean)]",
          ativado ? "translate-x-5" : "translate-x-0"
        )}
      />
    </button>
  );
}

// ---------------------------------------------------------------------------
// Aviso de estado
// ---------------------------------------------------------------------------

export type VarianteAviso = "info" | "alerta" | "erro" | "sucesso";

const CLASSES_VARIANTE_AVISO: Record<VarianteAviso, { caixa: string; titulo: string }> = {
  info: { caixa: "border-vital-pe/40 bg-vital-pe/10", titulo: "text-vital-pe" },
  alerta: {
    caixa: "border-estado-sobrecarga/40 bg-estado-sobrecarga/10",
    titulo: "text-estado-sobrecarga",
  },
  erro: { caixa: "border-vital-pv/40 bg-vital-pv/10", titulo: "text-vital-pv" },
  sucesso: { caixa: "border-accent/40 bg-accent/10", titulo: "text-accent" },
};

export interface PropsAvisoEstado extends HTMLAttributes<HTMLDivElement> {
  variante?: VarianteAviso;
  titulo?: ReactNode;
  /** Sobrescreve o `role` padrão (info/sucesso = status, alerta/erro = alert). */
  role?: "status" | "alert" | "note";
}

/** Caixa de feedback (informação, alerta, erro ou sucesso). */
export function AvisoEstado({
  variante = "info",
  titulo,
  role,
  className,
  children,
  ...resto
}: PropsAvisoEstado) {
  const classes = CLASSES_VARIANTE_AVISO[variante];
  const papelPadrao = variante === "alerta" || variante === "erro" ? "alert" : "status";

  return (
    <div
      role={role ?? papelPadrao}
      className={cn("rounded-lg border p-3 text-sm", classes.caixa, className)}
      {...resto}
    >
      {titulo ? <p className={cn("font-medium", classes.titulo)}>{titulo}</p> : null}
      {children ? (
        <div className={cn("leading-relaxed text-muted-foreground", Boolean(titulo) && "mt-1")}>
          {children}
        </div>
      ) : null}
    </div>
  );
}
