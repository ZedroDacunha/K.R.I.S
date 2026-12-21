export interface ConfigPortrait {
  obs: boolean;
  fundo: "transparente" | "escuro" | "tema";
  orientacao: "horizontal" | "vertical";
  mostrarNome: boolean;
  mostrarPv: boolean;
  mostrarPe: boolean;
  mostrarSan: boolean;
  mostrarCondicoes: boolean;
  atualizarSegundos: number;
  token: string | null;
}

export const CANAL_PORTRAIT_LOCAL = "kris-portrait";

const PADRAO: ConfigPortrait = {
  obs: false,
  fundo: "transparente",
  orientacao: "horizontal",
  mostrarNome: true,
  mostrarPv: true,
  mostrarPe: true,
  mostrarSan: true,
  mostrarCondicoes: true,
  atualizarSegundos: 5,
  token: null,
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

export function lerConfigPortrait(searchParams: Parametros): ConfigPortrait {
  const fundo = obterValor(searchParams, "fundo");
  const orientacao = obterValor(searchParams, "orientacao");
  const intervaloBruto = obterValor(searchParams, "atualizar");
  const intervaloNumero = intervaloBruto === undefined || intervaloBruto.trim() === ""
    ? PADRAO.atualizarSegundos
    : Number(intervaloBruto);
  const intervalo = Number.isFinite(intervaloNumero)
    ? Math.min(60, Math.max(0, Math.trunc(intervaloNumero)))
    : PADRAO.atualizarSegundos;
  const tokenBruto = obterValor(searchParams, "token");
  const token = tokenBruto?.trim() || null;

  return {
    obs: lerBooleano(obterValor(searchParams, "obs"), PADRAO.obs),
    fundo: fundo === "escuro" || fundo === "tema" || fundo === "transparente" ? fundo : PADRAO.fundo,
    orientacao: orientacao === "vertical" || orientacao === "horizontal" ? orientacao : PADRAO.orientacao,
    mostrarNome: lerBooleano(obterValor(searchParams, "nome"), PADRAO.mostrarNome),
    mostrarPv: lerBooleano(obterValor(searchParams, "pv"), PADRAO.mostrarPv),
    mostrarPe: lerBooleano(obterValor(searchParams, "pe"), PADRAO.mostrarPe),
    mostrarSan: lerBooleano(obterValor(searchParams, "san"), PADRAO.mostrarSan),
    mostrarCondicoes: lerBooleano(obterValor(searchParams, "condicoes"), PADRAO.mostrarCondicoes),
    atualizarSegundos: intervalo,
    token,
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
  const token = config.token?.trim();
  if (token) params.set("token", token);
  const consulta = params.toString();
  return \`/portrait/\${encodeURIComponent(id)}\${consulta ? \`?\${consulta}\` : ""}\`;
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
  if (/^https?:\\/\\//i.test(valor)) return valor;
  if (/^data:image\\/(png|jpeg|webp);base64,[a-z0-9+/]+=*$/i.test(valor)) return valor;
  return null;
}

export function notificarAtualizacaoPortraitLocal(agenteId: string): void {
  try {
    if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") return;
    const canal = new BroadcastChannel(CANAL_PORTRAIT_LOCAL);
    canal.postMessage({ agenteId });
    canal.close();
  } catch {
    // BroadcastChannel pode estar indisponível em SSR, Node ou contexto restrito.
  }
}
