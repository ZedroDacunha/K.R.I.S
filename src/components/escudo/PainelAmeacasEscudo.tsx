"use client";

import { useMemo, useState } from "react";
import { Copy, Eye, EyeOff, Plus, RefreshCw, Search, Shield, Swords, Trash2 } from "lucide-react";
import { EmblemaElemento } from "@/components/tema/EmblemaElemento";

import { FormularioAmeaca, DADOS_AMEACA_VAZIOS } from "@/components/escudo/FormularioAmeaca";
import { ModalConfirmacao } from "@/components/ui/ModalConfirmacao";
import { AvisoEstado, Badge, Botao, CampoTexto } from "@/components/ui/controles";
import { avaliarExpressao, parseExpressao } from "@/lib/regras/expressoes";
import { rngCriptografico } from "@/lib/regras/rng";
import { alternarVisibilidadeAmeaca, excluirAmeaca, salvarAmeaca } from "@/lib/supabase/escudo";
import type { Ameaca, DadosAmeaca, ItemIniciativa } from "@/schemas/escudo";
import type { RegistroRolagem } from "@/store/rolagemStore";

interface PropsPainelAmeacasEscudo {
  campanhaId: string;
  usuarioId: string;
  ehMestre: boolean;
  ameacas: Ameaca[];
  carregando: boolean;
  erro: string | null;
  onAtualizarAmeacas: () => Promise<void>;
  onUpsertAmeaca: (ameaca: Ameaca) => void;
  onRemoverAmeaca: (ameacaId: string) => void;
  onAdicionarNaIniciativa: (item: ItemIniciativa) => Promise<void>;
  onEnviarRolagem: (registro: RegistroRolagem, ocultaMestre: boolean) => Promise<void>;
  aoOcultarAmeaca?: (ameacaId: string) => void;
}

type FiltroAmeacas = "todas" | "visiveis" | "ocultas";

function novoIdentificador(): string {
  return globalThis.crypto.randomUUID();
}

function estadoQualitativo(ameaca: Ameaca): string {
  const { pvAtual, pvMax } = ameaca.dados;
  if (pvAtual === 0) return "Derrotada";
  if (pvMax > 0 && pvAtual <= Math.floor(pvMax / 4)) return "Crítica";
  if (pvMax > 0 && pvAtual <= Math.floor(pvMax / 2)) return "Machucada";
  return "Saudável";
}

function contarDados(expressao: string, multiplicador: number): number {
  const parseada = parseExpressao(expressao);
  const total = parseada.termos.reduce((soma, termo) => (
    soma + (termo.tipo === "lancamento" ? termo.quantidade * multiplicador : 0)
  ), 0);
  if (total > 100) {
    throw new Error("A rolagem excede o limite de 100 dados. Reduza a expressão ou o multiplicador.");
  }
  return total;
}

function criarRegistroRolagem(
  ameaca: Ameaca,
  ataqueNome: string,
  expressao: string,
  multiplicador: number
): RegistroRolagem {
  const avaliacao = avaliarExpressao(expressao, { multiplicadorCritico: multiplicador });
  return {
    tipo: "expressao",
    id: novoIdentificador(),
    criadoEm: new Date().toISOString(),
    titulo: `${ameaca.dados.nome} · ${ataqueNome}`,
    expressaoOriginal: avaliacao.expressaoOriginal,
    expressaoAvaliada: avaliacao.expressaoAvaliada,
    multiplicadorCritico: multiplicador,
    termos: avaliacao.detalhes.map((detalhe) => ({
      rotulo: detalhe.rotulo,
      sinal: detalhe.sinal,
      rolados: [...detalhe.rolados],
      subtotal: detalhe.subtotal,
    })),
    total: avaliacao.total,
    parametrosRepeticao: {
      titulo: `${ameaca.dados.nome} · ${ataqueNome}`,
      expressao,
      multiplicadorCritico: multiplicador,
    },
  };
}

export function PainelAmeacasEscudo({
  campanhaId,
  usuarioId,
  ehMestre,
  ameacas,
  carregando,
  erro,
  onAtualizarAmeacas,
  onUpsertAmeaca,
  onRemoverAmeaca,
  onAdicionarNaIniciativa,
  onEnviarRolagem,
  aoOcultarAmeaca,
}: PropsPainelAmeacasEscudo) {
  const dadosVazios = useMemo(() => DADOS_AMEACA_VAZIOS(), []);
  const mestreAutenticado = ehMestre && usuarioId.length > 0;
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState<FiltroAmeacas>("todas");
  const [formularioAberto, setFormularioAberto] = useState(false);
  const [ameacaEditando, setAmeacaEditando] = useState<Ameaca | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [erroLocal, setErroLocal] = useState<string | null>(null);
  const [ameacaExcluindo, setAmeacaExcluindo] = useState<Ameaca | null>(null);
  const [excluindo, setExcluindo] = useState(false);
  const [multiplicadores, setMultiplicadores] = useState<Record<string, number>>({});
  const [rolagensOcultas, setRolagensOcultas] = useState<Record<string, boolean>>({});
  const [statusRolagem, setStatusRolagem] = useState<Record<string, string>>({});
  const [iniciativaAberta, setIniciativaAberta] = useState<string | null>(null);
  const [valoresIniciativa, setValoresIniciativa] = useState<Record<string, string>>({});
  const [salvandoIniciativa, setSalvandoIniciativa] = useState(false);

  const ameacasVisiveis = useMemo(() => ameacas
    .filter((ameaca) => ehMestre || ameaca.visivelJogadores)
    .filter((ameaca) => ameaca.dados.nome.toLocaleLowerCase("pt-BR").includes(busca.trim().toLocaleLowerCase("pt-BR")))
    .filter((ameaca) => {
      if (!ehMestre || filtro === "todas") return true;
      return filtro === "visiveis" ? ameaca.visivelJogadores : !ameaca.visivelJogadores;
    })
    .sort((a, b) => a.dados.nome.localeCompare(b.dados.nome, "pt-BR")), [ameacas, busca, ehMestre, filtro]);

  async function salvarFormulario(dados: DadosAmeaca, visivelJogadores: boolean) {
    if (!mestreAutenticado) return;
    setSalvando(true);
    setErroLocal(null);
    const resultado = await salvarAmeaca(campanhaId, dados, {
      ameacaId: ameacaEditando?.id,
      visivelJogadores,
    });
    if (resultado.ok) {
      onUpsertAmeaca(resultado.dados);
      setFormularioAberto(false);
      setAmeacaEditando(null);
    } else {
      setErroLocal(resultado.erro);
    }
    setSalvando(false);
  }

  async function alternarVisibilidade(ameaca: Ameaca) {
    if (!mestreAutenticado) return;
    setErroLocal(null);
    const resultado = await alternarVisibilidadeAmeaca(ameaca.id, !ameaca.visivelJogadores);
    if (resultado.ok) {
      onUpsertAmeaca(resultado.dados);
      if (!resultado.dados.visivelJogadores) aoOcultarAmeaca?.(resultado.dados.id);
    } else setErroLocal(resultado.erro);
  }

  async function ajustarPv(ameaca: Ameaca, delta: number) {
    if (!mestreAutenticado) return;
    const pvAtual = Math.max(0, Math.min(ameaca.dados.pvMax, ameaca.dados.pvAtual + delta));
    await persistirPv(ameaca, pvAtual);
  }

  async function persistirPv(ameaca: Ameaca, pvAtual: number) {
    if (!mestreAutenticado) return;
    const anterior = ameaca;
    const otimista: Ameaca = {
      ...ameaca,
      dados: { ...ameaca.dados, pvAtual },
      atualizadoEm: new Date().toISOString(),
    };
    onUpsertAmeaca(otimista);
    const resultado = await salvarAmeaca(campanhaId, otimista.dados, {
      ameacaId: ameaca.id,
      visivelJogadores: ameaca.visivelJogadores,
    });
    if (resultado.ok) onUpsertAmeaca(resultado.dados);
    else {
      onUpsertAmeaca(anterior);
      setErroLocal(`Não foi possível atualizar os PV de ${ameaca.dados.nome}: ${resultado.erro}`);
    }
  }

  async function duplicar(ameaca: Ameaca) {
    if (!mestreAutenticado) return;
    const resultado = await salvarAmeaca(campanhaId, {
      ...ameaca.dados,
      nome: `${ameaca.dados.nome} (cópia)`,
      ataques: ameaca.dados.ataques.map((ataque) => ({ ...ataque, id: novoIdentificador() })),
    }, { visivelJogadores: false });
    if (resultado.ok) onUpsertAmeaca(resultado.dados);
    else setErroLocal(resultado.erro);
  }

  async function confirmarExclusao() {
    if (!ameacaExcluindo || !mestreAutenticado) return;
    setExcluindo(true);
    const resultado = await excluirAmeaca(ameacaExcluindo.id);
    if (resultado.ok) {
      onRemoverAmeaca(ameacaExcluindo.id);
      setAmeacaExcluindo(null);
    } else {
      setErroLocal(resultado.erro);
    }
    setExcluindo(false);
  }

  async function rolarAtaque(ameaca: Ameaca, ataqueId: string, ataqueNome: string, dano: string) {
    const chave = `${ameaca.id}:${ataqueId}`;
    try {
      const multiplicador = multiplicadores[chave] ?? 1;
      contarDados(dano, multiplicador);
      const registro = criarRegistroRolagem(ameaca, ataqueNome, dano, multiplicador);
      await onEnviarRolagem(registro, rolagensOcultas[ameaca.id] ?? false);
      setStatusRolagem((atual) => ({ ...atual, [chave]: "Rolagem enviada" }));
    } catch (causa) {
      setStatusRolagem((atual) => ({
        ...atual,
        [chave]: causa instanceof Error ? causa.message : "Não foi possível realizar a rolagem.",
      }));
    }
  }

  async function adicionarIniciativa(ameaca: Ameaca, valorTexto?: string) {
    const valor = valorTexto === undefined ? rngCriptografico(20) : Number(valorTexto);
    if (!Number.isSafeInteger(valor)) {
      setErroLocal("A iniciativa deve ser um número inteiro.");
      return;
    }
    setSalvandoIniciativa(true);
    await onAdicionarNaIniciativa({
      id: novoIdentificador(),
      nome: ameaca.dados.nome,
      tipo: "ameaca",
      referenciaId: ameaca.id,
      valor,
      observacao: "",
    });
    setIniciativaAberta(null);
    setValoresIniciativa((atual) => ({ ...atual, [ameaca.id]: "" }));
    setSalvandoIniciativa(false);
  }

  async function criarExemploFicticio() {
    const dados = DADOS_AMEACA_VAZIOS();
    const exemplo: DadosAmeaca = {
      ...dados,
      nome: "Ameaça de Exemplo",
      descricao: "Registro fictício genérico para testar o gerenciamento de ameaças.",
      pvAtual: 30,
      pvMax: 30,
      defesa: 14,
      ataques: [{ id: novoIdentificador(), nome: "Ataque Exemplo", dano: "1d8+2", observacao: "" }],
    };
    await salvarFormulario(exemplo, false);
  }

  return (
    <section className="space-y-4" aria-labelledby="titulo-ameacas">
      <p className="rounded-xl border border-accent/20 bg-accent/5 px-3 py-2.5 text-xs leading-relaxed text-muted-foreground">A visibilidade define quais ameaças os jogadores conseguem consultar. As alterações sincronizam em tempo real; use <strong className="font-medium text-foreground">Atualizar ameaças</strong> quando precisar buscar os dados novamente.</p>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h2 id="titulo-ameacas" className="text-lg font-semibold">Ameaças / NPCs</h2>
          <p className="text-sm text-muted-foreground">As alterações chegam em tempo real; use a atualização manual como alternativa.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Botao variante="contorno" tamanho="sm" onClick={() => void onAtualizarAmeacas()} carregando={carregando}>
            <RefreshCw className="h-4 w-4" />Atualizar ameaças
          </Botao>
          {ehMestre ? (
            <>
              <Botao tamanho="sm" onClick={() => { setAmeacaEditando(null); setFormularioAberto(true); }}>
                <Plus className="h-4 w-4" />Nova ameaça
              </Botao>
              {ameacas.length === 0 ? (
                <Botao variante="contorno" tamanho="sm" onClick={() => void criarExemploFicticio()}>
                  Criar ameaça de exemplo fictício
                </Botao>
              ) : null}
            </>
          ) : null}
        </div>
      </header>

      <div className="space-y-3">
        <CampoTexto id="busca-ameacas" rotulo="Buscar por nome" placeholder="Digite o nome da ameaça"
          value={busca} onChange={(evento) => setBusca(evento.target.value)} />
        {ehMestre ? (
          <div role="tablist" aria-label="Filtrar ameaças" className="flex gap-5 overflow-x-auto border-b border-border">
            {([{ id: "todas", label: "Todas" }, { id: "visiveis", label: "Visíveis" }, { id: "ocultas", label: "Ocultas" }] as const).map((opcao) => <button key={opcao.id} type="button" role="tab" aria-selected={filtro === opcao.id} onClick={() => setFiltro(opcao.id)} className={filtro === opcao.id ? "tab-link tab-ativa min-h-10 whitespace-nowrap text-sm" : "tab-link min-h-10 whitespace-nowrap text-sm"}>{opcao.label}</button>)}
          </div>
        ) : null}
      </div>

      {erro || erroLocal ? <AvisoEstado variante="erro" titulo="Não foi possível concluir a operação">{erroLocal ?? erro}</AvisoEstado> : null}
      {carregando && ameacas.length === 0 ? <p role="status" className="py-8 text-center text-sm text-muted-foreground">Carregando ameaças…</p> : null}
      {!carregando && ameacasVisiveis.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border px-4 py-10 text-center">
          <Shield className="mx-auto mb-3 h-7 w-7 text-muted-foreground" />
          <p className="font-medium">{ehMestre ? "Nenhuma ameaça encontrada." : "Nenhuma ameaça revelada pelo mestre até o momento."}</p>
          {ehMestre ? <p className="mt-1 text-sm text-muted-foreground">Crie um registro vazio e adicione apenas os dados que desejar.</p> : null}
        </div>
      ) : null}

      <div className="grid gap-3">
        {ameacasVisiveis.map((ameaca) => {
          const { dados } = ameaca;
          const estado = estadoQualitativo(ameaca);
          const percentualPv = dados.pvMax > 0 ? Math.max(0, Math.min(100, (dados.pvAtual / dados.pvMax) * 100)) : 0;
          return (
            <article key={ameaca.id} className="card-interativo relative isolate space-y-4 overflow-hidden rounded-xl border border-border bg-card p-4"><EmblemaElemento elemento="sangue" className="pointer-events-none absolute -left-5 -top-5 -z-10 h-28 w-28 text-vital-pv/10 opacity-10" />
              <header className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 space-y-2">
                  <h3 className="break-words text-base font-semibold">{dados.nome}</h3>
                  {ehMestre ? (
                    <div className="flex flex-wrap gap-2">
                      <Badge variante={ameaca.visivelJogadores ? "sucesso" : "neutro"}>{ameaca.visivelJogadores ? "Visível" : "Oculta"}</Badge>
                      {dados.pvAtual === 0 ? <Badge variante="erro">Derrotada</Badge> : null}
                      {dados.pvAtual > 0 && dados.pvMax > 0 && dados.pvAtual <= Math.floor(dados.pvMax / 2) ? <Badge variante="alerta">Machucada</Badge> : null}
                    </div>
                  ) : (
                    <Badge variante={estado === "Derrotada" ? "erro" : estado === "Crítica" ? "alerta" : "neutro"}>{estado}</Badge>
                  )}
                </div>
                {ehMestre ? (
                  <Botao variante="contorno" tamanho="sm" onClick={() => void alternarVisibilidade(ameaca)}>
                    {ameaca.visivelJogadores ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    {ameaca.visivelJogadores ? "Ocultar dos jogadores" : "Mostrar aos jogadores"}
                  </Botao>
                ) : null}
              </header>

              {ehMestre ? (
                <>
                  <section className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="text-muted-foreground">Pontos de vida</span>
                      <strong className="tabular-nums">{dados.pvAtual} / {dados.pvMax}</strong>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label={`Pontos de vida de ${dados.nome}`}
                      aria-valuemin={0} aria-valuemax={Math.max(1, dados.pvMax)} aria-valuenow={dados.pvAtual}>
                      <div className={`vital-barra-fill h-full rounded-full bg-vital-pv transition-[width] ${dados.pvAtual === 0 ? "fx-morrendo" : dados.pvMax > 0 && dados.pvAtual <= Math.floor(dados.pvMax / 2) ? "fx-machucado" : ""}`} style={{ width: `${percentualPv}%` }} />
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {[-10, -5, -1, 1, 5, 10].map((delta) => (
                        <Botao key={delta} variante="contorno" tamanho="sm" onClick={() => void ajustarPv(ameaca, delta)}>
                          {delta > 0 ? "+" : ""}{delta}
                        </Botao>
                      ))}
                      <label className="ml-auto flex items-center gap-2 text-xs text-muted-foreground">
                        PV atual
                        <input aria-label={`PV atual de ${dados.nome}`} className="w-20 rounded-lg border border-border bg-card px-2 py-1 text-right text-sm text-foreground"
                          type="number" min={0} max={dados.pvMax} step={1} defaultValue={dados.pvAtual}
                          onBlur={(evento) => {
                            const valor = Number(evento.target.value);
                            if (Number.isInteger(valor) && valor >= 0) void persistirPv(ameaca, Math.min(dados.pvMax, valor));
                            else evento.currentTarget.value = String(dados.pvAtual);
                          }} />
                      </label>
                    </div>
                  </section>

                  <dl className="grid gap-2 text-sm sm:grid-cols-2">
                    <div><dt className="text-xs text-muted-foreground">Defesa</dt><dd>{dados.defesa}</dd></div>
                    <div><dt className="text-xs text-muted-foreground">Deslocamento</dt><dd>{dados.deslocamento}</dd></div>
                  </dl>
                  {dados.descricao ? <p className="whitespace-pre-wrap text-sm">{dados.descricao}</p> : null}
                  {dados.referenciaPagina ? <p className="text-xs text-muted-foreground">Referência: {dados.referenciaPagina}</p> : null}
                  {dados.notas ? <div className="rounded-lg bg-muted p-3"><p className="mb-1 text-xs font-semibold text-muted-foreground">Notas do mestre</p><p className="whitespace-pre-wrap text-sm">{dados.notas}</p></div> : null}

                  <section className="space-y-3 border-t border-border pt-3">
                    <div className="flex items-center gap-2"><Swords className="h-4 w-4 text-muted-foreground" /><h4 className="text-sm font-semibold">Ataques</h4></div>
                    <label className="flex items-center gap-2 text-xs text-muted-foreground">
                      <input type="checkbox" className="accent-[var(--accent)]" checked={rolagensOcultas[ameaca.id] ?? false}
                        onChange={(evento) => setRolagensOcultas((atual) => ({ ...atual, [ameaca.id]: evento.target.checked }))} />
                      Rolagem oculta
                    </label>
                    {dados.ataques.length === 0 ? <p className="text-xs text-muted-foreground">Nenhum ataque cadastrado.</p> : null}
                    {dados.ataques.map((ataque) => {
                      const chave = `${ameaca.id}:${ataque.id}`;
                      return (
                        <div key={ataque.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-border p-3">
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium">{ataque.nome}</p>
                            <p className="text-xs text-muted-foreground">{ataque.dano}{ataque.observacao ? ` · ${ataque.observacao}` : ""}</p>
                            {statusRolagem[chave] ? <p role="status" className="mt-1 text-xs text-muted-foreground">{statusRolagem[chave]}</p> : null}
                          </div>
                          <select aria-label={`Multiplicador de ${ataque.nome}`} className="rounded-lg border border-border bg-card px-2 py-2 text-xs"
                            value={multiplicadores[chave] ?? 1}
                            onChange={(evento) => setMultiplicadores((atual) => ({ ...atual, [chave]: Number(evento.target.value) }))}>
                            <option value={1}>1x</option><option value={2}>2x</option><option value={3}>3x</option>
                          </select>
                          <Botao tamanho="sm" onClick={() => void rolarAtaque(ameaca, ataque.id, ataque.nome, ataque.dano)}>Rolar</Botao>
                        </div>
                      );
                    })}
                  </section>

                  <footer className="flex flex-wrap gap-2 border-t border-border pt-3">
                    <Botao variante="contorno" tamanho="sm" onClick={() => {
                      setIniciativaAberta(iniciativaAberta === ameaca.id ? null : ameaca.id);
                      setValoresIniciativa((atual) => ({ ...atual, [ameaca.id]: "0" }));
                    }}>Adicionar à iniciativa</Botao>
                    <Botao variante="contorno" tamanho="sm" onClick={() => void duplicar(ameaca)}><Copy className="h-4 w-4" />Duplicar</Botao>
                    <Botao variante="contorno" tamanho="sm" onClick={() => {
                      setAmeacaEditando(ameaca);
                      setFormularioAberto(true);
                    }}>Editar</Botao>
                    <Botao variante="perigo" tamanho="sm" onClick={() => setAmeacaExcluindo(ameaca)}><Trash2 className="h-4 w-4" />Excluir</Botao>
                  </footer>
                  {iniciativaAberta === ameaca.id ? (
                    <div className="flex flex-wrap items-end gap-2 rounded-lg border border-border bg-muted p-3">
                      <div className="w-28">
                        <CampoTexto id={`iniciativa-ameaca-${ameaca.id}`} rotulo="Iniciativa" type="number" step={1}
                          value={valoresIniciativa[ameaca.id] ?? "0"}
                          onChange={(evento) => setValoresIniciativa((atual) => ({ ...atual, [ameaca.id]: evento.target.value }))} />
                      </div>
                      <Botao tamanho="sm" onClick={() => void adicionarIniciativa(ameaca, valoresIniciativa[ameaca.id] ?? "0")} carregando={salvandoIniciativa}>Adicionar</Botao>
                      <Botao variante="contorno" tamanho="sm" onClick={() => void adicionarIniciativa(ameaca)} carregando={salvandoIniciativa}>Rolar 1d20</Botao>
                    </div>
                  ) : null}
                </>
              ) : (
                <div className="space-y-2">
                  {dados.descricao ? <p className="whitespace-pre-wrap text-sm">{dados.descricao}</p> : null}
                  {dados.referenciaPagina ? <p className="text-xs text-muted-foreground">Referência: {dados.referenciaPagina}</p> : null}
                </div>
              )}
            </article>
          );
        })}
      </div>

      <FormularioAmeaca aberto={formularioAberto}
        dados={ameacaEditando?.dados ?? dadosVazios}
        visivelInicial={ameacaEditando?.visivelJogadores ?? false}
        titulo={ameacaEditando ? "Editar ameaça" : "Nova ameaça"}
        salvando={salvando}
        onSalvar={salvarFormulario}
        onCancelar={() => { if (!salvando) { setFormularioAberto(false); setAmeacaEditando(null); } }} />

      <ModalConfirmacao aberto={Boolean(ameacaExcluindo)} titulo="Excluir ameaça"
        descricao={ameacaExcluindo ? `Deseja excluir "${ameacaExcluindo.dados.nome}"? Esta ação não pode ser desfeita.` : undefined}
        rotuloConfirmar="Excluir ameaça" varianteConfirmar="perigo" carregando={excluindo}
        onConfirmar={() => void confirmarExclusao()} onCancelar={() => { if (!excluindo) setAmeacaExcluindo(null); }}
        idBase="excluir-ameaca" />
    </section>
  );
}
