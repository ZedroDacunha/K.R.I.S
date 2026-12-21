export type PresetPortrait = "padrao" | "compacto" | "destaque" | "dossie" | "flutuante";
export type FontePortrait = "padrao" | "serif" | "mono" | "display";

export interface ConfigPortrait {
  obs: boolean; fundo: "transparente" | "escuro" | "tema"; orientacao: "horizontal" | "vertical";
  mostrarNome: boolean; mostrarPv: boolean; mostrarPe: boolean; mostrarSan: boolean; mostrarCondicoes: boolean;
  atualizarSegundos: number; token: string | null; preset: PresetPortrait; fonte: FontePortrait;
  escala: number; raio: number; opacidadeCard: number; corDestaque: string | null; corPv: string | null;
  corPe: string | null; corSan: string | null; corTexto: string | null; corCard: string | null;
  mostrarDado: boolean; animacoes: boolean; campanhaId: string | null;
}
export interface DeltasVitais { pv: number; pe: number; san: number; }
export interface RolagemOverlayPortrait {
  id: string; titulo: string; notacao: string; total: number; rolados?: number[]; mantido?: number; criadoEm: string;
}
export type MensagemCanalPortrait =
  | { tipo: "atualizar"; agenteId: string }
  | { tipo: "rolagem"; agenteId: string; rolagem: RolagemOverlayPortrait };

export const CANAL_PORTRAIT_LOCAL = "kris-portrait";
const PADRAO: ConfigPortrait = {
  obs: false, fundo: "transparente", orientacao: "horizontal", mostrarNome: true, mostrarPv: true,
  mostrarPe: true, mostrarSan: true, mostrarCondicoes: true, atualizarSegundos: 5, token: null,
  preset: "padrao", fonte: "padrao", escala: 1, raio: 12, opacidadeCard: 0.9, corDestaque: null,
  corPv: null, corPe: null, corSan: null, corTexto: null, corCard: null, mostrarDado: true,
  animacoes: true, campanhaId: null,
};
type Parametros = URLSearchParams | Record<string, string | string[] | undefined>;
function obterValor(params: Parametros, chave: string): string | undefined {
  if (params instanceof URLSearchParams) return params.get(chave) ?? undefined;
  const valor = params[chave];
  return Array.isArray(valor) ? valor[0] : valor;
}
function lerBooleano(valor: string | undefined, padrao: boolean): boolean {
  if (valor === undefined) return padrao;
  if (["true", "1", "sim"].includes(valor.toLowerCase())) return true;
  if (["false", "0", "nao", "não"].includes(valor.toLowerCase())) return false;
  return padrao;
}
function limitarNumero(valor: string | undefined, padrao: number, minimo: number, maximo: number, inteiro = false): number {
  if (valor === undefined || valor.trim() === "") return padrao;
  const numero = Number(valor);
  if (!Number.isFinite(numero)) return padrao;
  const limitado = Math.min(maximo, Math.max(minimo, numero));
  return inteiro ? Math.trunc(limitado) : limitado;
}
export function validarCorHexSegura(valor: string | null | undefined): string | null {
  if (typeof valor !== "string") return null;
  return /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(valor) ? valor : null;
}
export function validarUuidSimples(valor: string | null | undefined): string | null {
  if (typeof valor !== "string") return null;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(valor) ? valor : null;
}
const FONTES_SISTEMA: Record<FontePortrait, string> = {
  padrao: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  mono: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
  display: '"Arial Black", "Segoe UI", system-ui, sans-serif',
};
export function obterEstilosCustomPortrait(config: ConfigPortrait): Record<string, string> {
  const escala = Number.isFinite(config.escala) ? Math.min(1.5, Math.max(0.75, config.escala)) : 1;
  const raio = Number.isFinite(config.raio) ? Math.min(32, Math.max(0, Math.trunc(config.raio))) : 12;
  const opacidade = Number.isFinite(config.opacidadeCard) ? Math.min(1, Math.max(0, config.opacidadeCard)) : 0.9;
  const estilos: Record<string, string> = {
    "--portrait-escala": String(escala),
    "--portrait-raio": `${raio}px`,
    "--portrait-opacidade-card": config.preset === "flutuante" ? "0" : String(opacidade),
    "--portrait-fonte": FONTES_SISTEMA[config.fonte] ?? FONTES_SISTEMA.padrao,
  };
  const cores: Array<[string, string | null]> = [
    ["--portrait-cor-destaque", config.corDestaque], ["--portrait-cor-pv", config.corPv],
    ["--portrait-cor-pe", config.corPe], ["--portrait-cor-san", config.corSan],
    ["--portrait-cor-texto", config.corTexto], ["--portrait-cor-card", config.corCard],
  ];
  for (const [propriedade, valor] of cores) {
    const cor = validarCorHexSegura(valor);
    if (cor) estilos[propriedade] = cor;
  }
  return estilos;
}
export function gerarSnippetCssObs(config: ConfigPortrait): string {
  const estilo = obterEstilosCustomPortrait(config);
  return [
    "/* K.R.I.S. — personalização visual para OBS. Cole no campo Custom CSS. */",
    "[data-portrait-raiz] {",
    `  transform: scale(${estilo["--portrait-escala"]}) !important;`,
    `  border-radius: ${estilo["--portrait-raio"]} !important;`,
    `  font-family: ${estilo["--portrait-fonte"]} !important;`,
    `  color: ${estilo["--portrait-cor-texto"] ?? "inherit"} !important;`,
    `  background-color: color-mix(in srgb, ${estilo["--portrait-cor-card"] ?? "#171b25"} ${Number(estilo["--portrait-opacidade-card"]) * 100}%, transparent) !important;`,
    "}",
    "[data-portrait-avatar] { border-radius: inherit; }",
    "[data-portrait-nome] {",
    `  color: ${estilo["--portrait-cor-destaque"] ?? "inherit"} !important;`,
    "}",
    '[data-portrait-barra="pv"] {', `  background-color: ${estilo["--portrait-cor-pv"] ?? "currentColor"} !important;`, "}",
    '[data-portrait-barra="pe"] {', `  background-color: ${estilo["--portrait-cor-pe"] ?? "currentColor"} !important;`, "}",
    '[data-portrait-barra="san"] {', `  background-color: ${estilo["--portrait-cor-san"] ?? "currentColor"} !important;`, "}",
    "[data-portrait-condicoes] { text-shadow: 0 1px 2px #000000; }",
    "[data-portrait-dado] { font-weight: 800; }",
  ].join("\n");
}
export function lerConfigPortrait(searchParams: Parametros): ConfigPortrait {
  const fundo = obterValor(searchParams, "fundo");
  const orientacao = obterValor(searchParams, "orientacao");
  const preset = obterValor(searchParams, "preset");
  const fonte = obterValor(searchParams, "fonte");
  return {
    obs: lerBooleano(obterValor(searchParams, "obs"), PADRAO.obs),
    fundo: fundo === "escuro" || fundo === "tema" || fundo === "transparente" ? fundo : PADRAO.fundo,
    orientacao: orientacao === "vertical" || orientacao === "horizontal" ? orientacao : PADRAO.orientacao,
    mostrarNome: lerBooleano(obterValor(searchParams, "nome"), PADRAO.mostrarNome),
    mostrarPv: lerBooleano(obterValor(searchParams, "pv"), PADRAO.mostrarPv),
    mostrarPe: lerBooleano(obterValor(searchParams, "pe"), PADRAO.mostrarPe),
    mostrarSan: lerBooleano(obterValor(searchParams, "san"), PADRAO.mostrarSan),
    mostrarCondicoes: lerBooleano(obterValor(searchParams, "condicoes"), PADRAO.mostrarCondicoes),
    atualizarSegundos: limitarNumero(obterValor(searchParams, "atualizar"), PADRAO.atualizarSegundos, 0, 60, true),
    token: obterValor(searchParams, "token")?.trim() || null,
    preset: ["padrao", "compacto", "destaque", "dossie", "flutuante"].includes(preset ?? "") ? preset as PresetPortrait : PADRAO.preset,
    fonte: ["padrao", "serif", "mono", "display"].includes(fonte ?? "") ? fonte as FontePortrait : PADRAO.fonte,
    escala: limitarNumero(obterValor(searchParams, "escala"), 1, 0.75, 1.5),
    raio: limitarNumero(obterValor(searchParams, "raio"), 12, 0, 32, true),
    opacidadeCard: limitarNumero(obterValor(searchParams, "opacidadeCard") ?? obterValor(searchParams, "opacidade"), 0.9, 0, 1),
    corDestaque: validarCorHexSegura(obterValor(searchParams, "corDestaque") ?? obterValor(searchParams, "destaque")),
    corPv: validarCorHexSegura(obterValor(searchParams, "corPv")),
    corPe: validarCorHexSegura(obterValor(searchParams, "corPe")),
    corSan: validarCorHexSegura(obterValor(searchParams, "corSan")),
    corTexto: validarCorHexSegura(obterValor(searchParams, "corTexto")),
    corCard: validarCorHexSegura(obterValor(searchParams, "corCard")),
    mostrarDado: lerBooleano(obterValor(searchParams, "mostrarDado") ?? obterValor(searchParams, "dado"), true),
    animacoes: lerBooleano(obterValor(searchParams, "animacoes"), true),
    campanhaId: validarUuidSimples(obterValor(searchParams, "campanhaId") ?? obterValor(searchParams, "campanha")),
  };
}
export function montarUrlPortrait(id: string, config: ConfigPortrait): string {
  const params = new URLSearchParams();
  if (config.obs) params.set("obs", "true");
  if (config.fundo !== PADRAO.fundo) params.set("fundo", config.fundo);
  if (config.orientacao !== PADRAO.orientacao) params.set("orientacao", config.orientacao);
  if (!config.mostrarNome) params.set("nome", "false");
  if (!config.mostrarPv) params.set("pv", "false");
  if (!config.mostrarPe) params.set("pe", "false");
  if (!config.mostrarSan) params.set("san", "false");
  if (!config.mostrarCondicoes) params.set("condicoes", "false");
  if (config.atualizarSegundos !== PADRAO.atualizarSegundos) params.set("atualizar", String(config.atualizarSegundos));
  if (config.token?.trim()) params.set("token", config.token.trim());
  if (config.preset !== PADRAO.preset) params.set("preset", config.preset);
  if (config.fonte !== PADRAO.fonte) params.set("fonte", config.fonte);
  if (config.escala !== PADRAO.escala) params.set("escala", String(config.escala));
  if (config.raio !== PADRAO.raio) params.set("raio", String(config.raio));
  if (config.opacidadeCard !== PADRAO.opacidadeCard) params.set("opacidadeCard", String(config.opacidadeCard));
  const cores: Array<[string, string | null]> = [
    ["corDestaque", config.corDestaque], ["corPv", config.corPv], ["corPe", config.corPe],
    ["corSan", config.corSan], ["corTexto", config.corTexto], ["corCard", config.corCard],
  ];
  for (const [chave, valor] of cores) {
    const cor = validarCorHexSegura(valor);
    if (cor) params.set(chave, cor);
  }
  if (!config.mostrarDado) params.set("mostrarDado", "false");
  if (!config.animacoes) params.set("animacoes", "false");
  const campanha = validarUuidSimples(config.campanhaId);
  if (campanha) params.set("campanhaId", campanha);
  const consulta = params.toString();
  return `/portrait/${encodeURIComponent(id)}${consulta ? `?${consulta}` : ""}`;
}
export function calcularDeltasVitais(anterior: { pv: number; pe: number; san: number } | null, atual: { pv: number; pe: number; san: number }): DeltasVitais {
  if (!anterior) return { pv: 0, pe: 0, san: 0 };
  return { pv: atual.pv - anterior.pv, pe: atual.pe - anterior.pe, san: atual.san - anterior.san };
}
function validarRolagem(valor: unknown): RolagemOverlayPortrait | null {
  if (!valor || typeof valor !== "object") return null;
  const item = valor as Record<string, unknown>;
  if (typeof item.id !== "string" || !item.id || typeof item.titulo !== "string" ||
      typeof item.notacao !== "string" || typeof item.total !== "number" || !Number.isFinite(item.total) ||
      typeof item.criadoEm !== "string") return null;
  const rolados = Array.isArray(item.rolados) && item.rolados.every((numero) => typeof numero === "number" && Number.isFinite(numero))
    ? item.rolados as number[] : undefined;
  const mantido = typeof item.mantido === "number" && Number.isFinite(item.mantido) ? item.mantido : undefined;
  return { id: item.id, titulo: item.titulo, notacao: item.notacao, total: item.total, rolados, mantido, criadoEm: item.criadoEm };
}
export function lerMensagemCanalPortrait(payload: unknown): MensagemCanalPortrait | null {
  if (!payload || typeof payload !== "object") return null;
  const item = payload as Record<string, unknown>;
  if (typeof item.agenteId !== "string" || !item.agenteId) return null;
  if (item.tipo === undefined || item.tipo === "atualizar") return { tipo: "atualizar", agenteId: item.agenteId };
  if (item.tipo === "rolagem") {
    const rolagem = validarRolagem(item.rolagem);
    return rolagem ? { tipo: "rolagem", agenteId: item.agenteId, rolagem } : null;
  }
  return null;
}
export function notificarAtualizacaoPortraitLocal(agenteId: string): void {
  try {
    if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") return;
    const canal = new BroadcastChannel(CANAL_PORTRAIT_LOCAL);
    canal.postMessage({ tipo: "atualizar", agenteId } satisfies MensagemCanalPortrait);
    canal.close();
  } catch {
    // O canal local pode estar indisponível em SSR, Node ou contexto restrito.
  }
}
const ROLAGENS_NOTIFICADAS = new Set<string>();

export function notificarRolagemPortraitLocal(agenteId: string, rolagem: RolagemOverlayPortrait): void {
  if (ROLAGENS_NOTIFICADAS.has(rolagem.id)) return;
  ROLAGENS_NOTIFICADAS.add(rolagem.id);
  if (typeof window !== "undefined") window.setTimeout(() => ROLAGENS_NOTIFICADAS.delete(rolagem.id), 6000);
  try {
    if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") return;
    const canal = new BroadcastChannel(CANAL_PORTRAIT_LOCAL);
    canal.postMessage({ tipo: "rolagem", agenteId, rolagem } satisfies MensagemCanalPortrait);
    canal.close();
  } catch {
    // Falhas do canal local não devem interromper o rolador.
  }
}
export function calcularPercentualVital(atual: number, maximo: number): number {
  if (!Number.isFinite(atual) || !Number.isFinite(maximo) || maximo <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((atual / maximo) * 100)));
}
export function classificarEstadoVital(atual: number, maximo: number): "normal" | "machucado" | "critico" | "zerado" {
  if (atual <= 0) return "zerado";
  if (maximo > 0 && atual <= Math.floor(maximo * 0.25)) return "critico";
  if (maximo > 0 && atual <= Math.floor(maximo / 2)) return "machucado";
  return "normal";
}
export function validarUrlAvatarPortrait(url: string | null | undefined): string | null {
  if (!url) return null;
  const valor = url.trim();
  if (/^https?:\/\//i.test(valor)) return valor;
  if (/^data:image\/(png|jpeg|webp);base64,[a-z0-9+/]+=*$/i.test(valor)) return valor;
  return null;
}
