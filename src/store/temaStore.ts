/**
 * Store do tema (cor de destaque personalizável).
 *
 * Regras de docs/ARCHITECTURE.md §7:
 *  - tema escuro é o único da Fase 1; a cor de destaque é um token (`--accent`);
 *  - os componentes nunca hardcodam cor: leem o token via utilitários Tailwind
 *    (`bg-accent`, `text-accent`…);
 *  - a escolha do usuário é persistida em `preferencias` (Dexie).
 *
 * Os presets usam a mesma notação do `:root` de `src/app/globals.css`
 * (HSL sem o invólucro `hsl()`), ex.: `"168 70% 45%"`.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { create } from "zustand";

import { obterPreferencia, salvarPreferencia } from "@/lib/db/fichas";

// ---------------------------------------------------------------------------
// Presets e constantes
// ---------------------------------------------------------------------------

/** Preset de cor de destaque. */
export interface PresetTema {
  id: string;
  /** Nome exibido na interface (PT-BR). */
  nome: string;
  /** Cores descritivas para leitores de tela. */
  descricao: string;
  /** HSL sem `hsl()` — mesmo formato do token `--accent`. */
  hsl: string;
}

/** Presets sóbrios, com contraste alto sobre o fundo escuro. */
export const PRESETS_TEMA: readonly PresetTema[] = [
  {
    id: "verde-agua",
    nome: "Verde-água",
    descricao: "Verde-água — cor padrão do tema",
    hsl: "168 70% 45%",
  },
  {
    id: "ambar",
    nome: "Âmbar",
    descricao: "Âmbar quente",
    hsl: "38 85% 55%",
  },
  {
    id: "carmesim",
    nome: "Carmesim",
    descricao: "Vermelho carmesim profundo",
    hsl: "352 65% 52%",
  },
  {
    id: "azul-ardosia",
    nome: "Azul-ardósia",
    descricao: "Azul-ardósia frio",
    hsl: "212 75% 58%",
  },
  {
    id: "violeta",
    nome: "Violeta",
    descricao: "Violeta suave",
    hsl: "268 58% 62%",
  },
];

/** Cor de destaque padrão (idêntica ao `--accent` de `:root`). */
export const COR_DESTAQUE_PADRAO = PRESETS_TEMA[0].hsl;

export type TemaElemento = "padrao" | "sangue" | "morte" | "conhecimento" | "energia" | "medo";
export interface OpcaoTemaElemento { id: TemaElemento; nome: string; descricao: string; hsl: string; }
export const TEMAS_ELEMENTAIS: readonly OpcaoTemaElemento[] = [
  { id: "padrao", nome: "Espectral", descricao: "Violeta espectral e linha multicolorida", hsl: "268 88% 62%" },
  { id: "sangue", nome: "Sangue", descricao: "Instinto e emoção extrema", hsl: "354 82% 56%" },
  { id: "morte", nome: "Morte", descricao: "Fim, entropia e tempo", hsl: "40 12% 81%" },
  { id: "conhecimento", nome: "Conhecimento", descricao: "Ordem, lógica e razão", hsl: "40 44% 51%" },
  { id: "energia", nome: "Energia", descricao: "Caos e transformação", hsl: "334 100% 58%" },
  { id: "medo", nome: "Medo", descricao: "O Medo é impossível", hsl: "218 26% 92%" },
];
export const CHAVE_TEMA_LOCAL = "kris.tema" as const;
const ALIASES_TEMA_ANTIGO: Record<string, TemaElemento> = {
  "verde-agua": "padrao", ambar: "conhecimento", carmesim: "sangue",
  "azul-ardosia": "medo", violeta: "energia",
};
export function normalizarTemaSalvo(valor: unknown): TemaElemento {
  if (typeof valor !== "string") return "padrao";
  if (TEMAS_ELEMENTAIS.some((tema) => tema.id === valor)) return valor as TemaElemento;
  return ALIASES_TEMA_ANTIGO[valor] ?? "padrao";
}

/** Texto escuro usado sobre cores de destaque claras. */
export const FOREGROUND_ESCURO = "222 20% 5%" as const;

/** Texto claro usado sobre cores de destaque escuras. */
export const FOREGROUND_CLARO = "0 0% 96%" as const;

/** Chave da preferência persistida no banco local. */
export const CHAVE_PREFERENCIA_TEMA = "tema.corDestaque" as const;

// ---------------------------------------------------------------------------
// Helpers puros de cor (HSL "H S% L%" ↔ RGB/HEX e contraste)
// ---------------------------------------------------------------------------

const REGEX_HSL = /^(\d{1,3})\s+(\d{1,3})%\s+(\d{1,3})%$/;

/** Componentes numéricos de uma cor HSL. */
export interface ComponentesHsl {
  h: number;
  s: number;
  l: number;
}

/** `true` quando a string está no formato `"H S% L%"` e faixa válida. */
export function corHslValida(hsl: string): boolean {
  const partes = analisarHsl(hsl);
  return partes !== null;
}

/**
 * Interpreta `"H S% L%"`; retorna `null` se o formato/faixa for inválido.
 * Preferimos `null` (e não exceção) para permitir uso em validação de entrada.
 */
export function analisarHsl(hsl: string): ComponentesHsl | null {
  if (typeof hsl !== "string") return null;
  const resultado = REGEX_HSL.exec(hsl.trim());
  if (!resultado) return null;

  const h = Number(resultado[1]);
  const s = Number(resultado[2]);
  const l = Number(resultado[3]);
  if (h > 360 || s > 100 || l > 100) return null;

  return { h, s, l };
}

/** Normaliza espaçamento e valida a cor; lança erro em PT-BR se inválida. */
export function normalizarHsl(hsl: string): string {
  const partes = analisarHsl(hsl);
  if (!partes) {
    throw new Error(
      `Cor de destaque inválida: "${String(hsl)}". Use o formato "H S% L%" (ex.: "168 70% 45%").`
    );
  }
  return `${partes.h} ${partes.s}% ${partes.l}%`;
}

/**
 * Converte HSL (`"H S% L%"`) em RGB normalizado (canais de 0 a 1).
 * Fórmula padrão HSL→RGB (h em graus, s e l em porcentagem).
 */
function hslParaRgbNormalizado({ h, s, l }: ComponentesHsl): [number, number, number] {
  const saturacao = s / 100;
  const luminosidade = l / 100;
  const a = saturacao * Math.min(luminosidade, 1 - luminosidade);

  const canal = (n: number): number => {
    const k = (n + h / 30) % 12;
    return luminosidade - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };

  return [canal(0), canal(8), canal(4)];
}

/** Converte um canal sRGB (0..1) para o valor linear usado em luminância. */
function canalParaLinear(canal: number): number {
  return canal <= 0.03928 ? canal / 12.92 : ((canal + 0.055) / 1.055) ** 2.4;
}

/** Luminância relativa (WCAG) de uma cor HSL. */
export function luminanciaRelativa(hsl: string): number {
  const partes = analisarHsl(hsl);
  if (!partes) {
    throw new Error(
      `Cor de destaque inválida: "${String(hsl)}". Use o formato "H S% L%" (ex.: "168 70% 45%").`
    );
  }
  const [r, g, b] = hslParaRgbNormalizado(partes);
  return (
    0.2126 * canalParaLinear(r) + 0.7152 * canalParaLinear(g) + 0.0722 * canalParaLinear(b)
  );
}

/** Razão de contraste WCAG entre duas luminâncias relativas (>= 1). */
function razaoContraste(luminanciaA: number, luminanciaB: number): number {
  const maior = Math.max(luminanciaA, luminanciaB);
  const menor = Math.min(luminanciaA, luminanciaB);
  return (maior + 0.05) / (menor + 0.05);
}

/**
 * Escolhe o `--accent-foreground` legível sobre a cor de destaque informada.
 * Compara a razão de contraste com o texto escuro e com o texto claro do tema
 * e devolve o que garante maior legibilidade.
 */
export function calcularContrasteForeground(hsl: string): string {
  const luminancia = luminanciaRelativa(hsl);
  const comEscuro = razaoContraste(luminancia, luminanciaRelativa(FOREGROUND_ESCURO));
  const comClaro = razaoContraste(luminancia, luminanciaRelativa(FOREGROUND_CLARO));
  return comEscuro >= comClaro ? FOREGROUND_ESCURO : FOREGROUND_CLARO;
}

/** Converte `"H S% L%"` em `#rrggbb` (usado pelo `<input type="color">`). */
export function converterHslParaHex(hsl: string): string {
  const partes = analisarHsl(hsl);
  if (!partes) {
    throw new Error(
      `Cor de destaque inválida: "${String(hsl)}". Use o formato "H S% L%" (ex.: "168 70% 45%").`
    );
  }
  const hex = hslParaRgbNormalizado(partes)
    .map((canal) => Math.round(canal * 255))
    .map((valor) => valor.toString(16).padStart(2, "0"))
    .join("");
  return `#${hex}`;
}

/** Converte `#rrggbb` (ou `#rgb`) em `"H S% L%"` com componentes inteiros. */
export function converterHexParaHsl(hex: string): string {
  const limpo = String(hex).trim().replace(/^#/, "");
  const expandido =
    limpo.length === 3
      ? limpo
          .split("")
          .map((caractere) => caractere + caractere)
          .join("")
      : limpo;

  if (!/^[0-9a-fA-F]{6}$/.test(expandido)) {
    throw new Error(`Cor hexadecimal inválida: "${String(hex)}". Use o formato "#rrggbb".`);
  }

  const r = parseInt(expandido.slice(0, 2), 16) / 255;
  const g = parseInt(expandido.slice(2, 4), 16) / 255;
  const b = parseInt(expandido.slice(4, 6), 16) / 255;

  const maximo = Math.max(r, g, b);
  const minimo = Math.min(r, g, b);
  const delta = maximo - minimo;
  const luminosidade = (maximo + minimo) / 2;

  let matiz = 0;
  let saturacao = 0;

  if (delta !== 0) {
    saturacao = delta / (1 - Math.abs(2 * luminosidade - 1));
    if (maximo === r) {
      matiz = ((g - b) / delta) % 6;
    } else if (maximo === g) {
      matiz = (b - r) / delta + 2;
    } else {
      matiz = (r - g) / delta + 4;
    }
    matiz *= 60;
    if (matiz < 0) matiz += 360;
  }

  return `${Math.round(matiz)} ${Math.round(saturacao * 100)}% ${Math.round(
    luminosidade * 100
  )}%`;
}

// ---------------------------------------------------------------------------
// Aplicação no documento
// ---------------------------------------------------------------------------

/**
 * Escreve `--accent` e `--accent-foreground` no elemento raiz.
 * Silencioso no servidor (SSR) — não há `document`.
 */
function aplicarNoDocumento(hsl: string): void {
  if (typeof document === "undefined") return;
  const raiz = document.documentElement;
  raiz.style.setProperty("--accent", hsl);
  raiz.style.setProperty("--accent-foreground", calcularContrasteForeground(hsl));
}

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

export interface EstadoTema {
  /** Cor de destaque atual no formato `"H S% L%"`. */
  corDestaque: string;
  tema: TemaElemento;
  selecionarTema: (tema: TemaElemento) => Promise<void>;
  /** `true` depois da leitura inicial das preferências locais. */
  carregado: boolean;
  /** Mensagem de erro em PT-BR (exibida na interface). */
  erro: string | null;
  /** Valida, aplica no documento e persiste a cor de destaque. */
  aplicarCorDestaque: (hsl: string) => Promise<void>;
  /** Aplica um preset pelo `id` (ver `PRESETS_TEMA`). */
  selecionarPreset: (idPreset: string) => Promise<void>;
  /** Volta para a cor padrão (verde-água). */
  restaurarPadrao: () => Promise<void>;
  /** Lê a preferência salva no banco local (chamar ao montar o app). */
  carregarTemaLocal: () => Promise<void>;
  /** Limpa o erro exibido. */
  limparErro: () => void;
}

export const useTemaStore = create<EstadoTema>()((set, get) => ({
  corDestaque: COR_DESTAQUE_PADRAO,
  tema: "padrao",
  carregado: false,
  erro: null,

  async selecionarTema(tema) {
    const valido = TEMAS_ELEMENTAIS.some((item) => item.id === tema) ? tema : "padrao";
    const opcao = TEMAS_ELEMENTAIS.find((item) => item.id === valido) ?? TEMAS_ELEMENTAIS[0];
    if (typeof document !== "undefined") document.documentElement.dataset.tema = valido;
    aplicarNoDocumento(opcao.hsl);
    set({ tema: valido, corDestaque: opcao.hsl, erro: null });
    try { if (typeof window !== "undefined") window.localStorage.setItem(CHAVE_TEMA_LOCAL, valido); }
    catch { set({ erro: "O tema foi aplicado, mas não foi possível salvá-lo neste dispositivo." }); }
    try { await salvarPreferencia(CHAVE_PREFERENCIA_TEMA, opcao.hsl); } catch { /* A escolha continua ativa nesta sessão. */ }
  },

  async aplicarCorDestaque(hsl) {
    let normalizada: string;
    try {
      normalizada = normalizarHsl(hsl);
    } catch (causa) {
      const mensagem = causa instanceof Error ? causa.message : String(causa);
      set({ erro: mensagem });
      return;
    }

    aplicarNoDocumento(normalizada);
    set({ corDestaque: normalizada, erro: null });

    try {
      await salvarPreferencia(CHAVE_PREFERENCIA_TEMA, normalizada);
    } catch {
      set({
        erro: "Não foi possível salvar a cor de destaque neste dispositivo. A prévia continua ativa.",
      });
    }
  },

  async selecionarPreset(idPreset) {
    const preset = PRESETS_TEMA.find((item) => item.id === idPreset);
    if (!preset) {
      set({ erro: `Preset de tema desconhecido: "${idPreset}".` });
      return;
    }
    await get().aplicarCorDestaque(preset.hsl);
  },

  async restaurarPadrao() {
    await get().selecionarTema("padrao");
  },

  async carregarTemaLocal() {
    if (typeof window === "undefined") return;

    try {
      const valorSalvo =
        window.localStorage.getItem(CHAVE_TEMA_LOCAL) ??
        window.localStorage.getItem("tema") ??
        window.localStorage.getItem("temaSelecionado");
      const tema = normalizarTemaSalvo(valorSalvo);
      const preferenciaCor = await obterPreferencia<string>(CHAVE_PREFERENCIA_TEMA);
      const opcao = TEMAS_ELEMENTAIS.find((item) => item.id === tema) ?? TEMAS_ELEMENTAIS[0];
      const hsl = valorSalvo
        ? opcao.hsl
        : typeof preferenciaCor === "string" && corHslValida(preferenciaCor)
          ? normalizarHsl(preferenciaCor)
          : opcao.hsl;

      document.documentElement.dataset.tema = tema;
      aplicarNoDocumento(hsl);
      set({ tema, corDestaque: hsl, carregado: true, erro: null });
    } catch {
      document.documentElement.dataset.tema = "padrao";
      aplicarNoDocumento(COR_DESTAQUE_PADRAO);
      set({
        tema: "padrao",
        corDestaque: COR_DESTAQUE_PADRAO,
        carregado: true,
        erro: "Não foi possível ler o tema salvo; usando o padrão.",
      });
    }
  },

  limparErro() {
    set({ erro: null });
  },
}));
