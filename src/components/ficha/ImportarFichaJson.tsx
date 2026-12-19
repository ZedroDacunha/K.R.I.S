"use client";

/**
 * Botão de importação de ficha por JSON (usado na Home e na lista de agentes).
 *
 * Fluxo:
 * 1. lê o arquivo e prepara a ficha (`importarFichaDeArquivo`);
 * 2. erros de JSON/versão/edição/campos aparecem em PT-BR com detalhes;
 * 3. divergências de derivados são avisadas (o motor sempre prevalece);
 * 4. conflito de `id` abre `ModalConfirmacao` com "cópia (novo ID)" ou
 *    "substituir" — nada é sobrescrito silenciosamente.
 *
 * Projeto de fã não oficial, gratuito e sem monetização;
 * contém material gerado/assistido por inteligência artificial.
 */
import { useRef, useState } from "react";
import { Upload } from "lucide-react";

import { AvisoEstado, Botao } from "@/components/ui/controles";
import type { TamanhoBotao, VarianteBotao } from "@/components/ui/controles";
import { ModalConfirmacao } from "@/components/ui/ModalConfirmacao";
import { confirmarImportacaoFicha, importarFichaDeArquivo } from "@/lib/db/importar";
import type { DivergenciaDerivado, ModoImportacao } from "@/lib/db/importar";
import type { Ficha } from "@/schemas/ficha";

export interface PropsImportarFichaJson {
  /** Chamado depois de gravar (para a tela recarregar a lista). */
  aoImportar: (ficha: Ficha) => void;
  rotulo?: string;
  variante?: VarianteBotao;
  tamanho?: TamanhoBotao;
  className?: string;
}

interface ErroImportacao {
  erro: string;
  detalhes: string[];
}

/** Botão + diálogos de importação de ficha em JSON. */
export function ImportarFichaJson({
  aoImportar,
  rotulo = "Importar JSON",
  variante = "contorno",
  tamanho = "md",
  className,
}: PropsImportarFichaJson) {
  const entradaRef = useRef<HTMLInputElement | null>(null);

  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<ErroImportacao | null>(null);
  const [avisos, setAvisos] = useState<string[]>([]);
  const [divergencias, setDivergencias] = useState<DivergenciaDerivado[]>([]);
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [pendente, setPendente] = useState<Ficha | null>(null);

  const limparEstado = () => {
    setErro(null);
    setAvisos([]);
    setDivergencias([]);
    setMensagem(null);
  };

  const selecionarArquivo = async (arquivo: File | undefined) => {
    if (!arquivo) return;

    limparEstado();
    setOcupado(true);
    try {
      const resultado = await importarFichaDeArquivo(arquivo);

      if (!resultado.sucesso) {
        setErro({ erro: resultado.erro, detalhes: resultado.detalhes });
        return;
      }

      setAvisos(resultado.avisos);
      setDivergencias(resultado.divergenciasDerivados);

      if (resultado.conflitoId) {
        // Não sobrescreve: o usuário decide no modal.
        setPendente(resultado.ficha);
        return;
      }

      // Sem conflito: grava preservando o `id` do arquivo.
      const gravada = await confirmarImportacaoFicha(resultado.ficha, "substituir");
      setMensagem(`Ficha "${gravada.nome}" importada com sucesso.`);
      aoImportar(gravada);
    } catch (causa) {
      setErro({
        erro: causa instanceof Error ? causa.message : String(causa),
        detalhes: [],
      });
    } finally {
      setOcupado(false);
    }
  };

  const resolverConflito = async (modo: ModoImportacao) => {
    if (!pendente) return;

    setOcupado(true);
    try {
      const gravada = await confirmarImportacaoFicha(pendente, modo);
      setPendente(null);
      setMensagem(
        modo === "nova-copia"
          ? `Ficha "${gravada.nome}" importada como cópia (novo ID).`
          : `Ficha "${gravada.nome}" substituída pela versão do arquivo.`
      );
      aoImportar(gravada);
    } catch (causa) {
      setPendente(null);
      setErro({
        erro: causa instanceof Error ? causa.message : String(causa),
        detalhes: [],
      });
    } finally {
      setOcupado(false);
    }
  };

  return (
    <div className={className}>
      <input
        ref={entradaRef}
        type="file"
        accept=".json,application/json"
        className="sr-only"
        aria-label="Selecionar arquivo JSON de ficha"
        onChange={(evento) => {
          void selecionarArquivo(evento.target.files?.[0]);
          evento.target.value = "";
        }}
      />

      <Botao
        variante={variante}
        tamanho={tamanho}
        carregando={ocupado}
        onClick={() => entradaRef.current?.click()}
      >
        <Upload aria-hidden="true" className="h-4 w-4" />
        {rotulo}
      </Botao>

      <div className="mt-3 space-y-2 empty:mt-0">
        {erro ? (
          <AvisoEstado variante="erro" titulo={erro.erro}>
            {erro.detalhes.length > 0 ? (
              <ul className="list-disc space-y-1 pl-4">
                {erro.detalhes.map((detalhe) => (
                  <li key={detalhe}>{detalhe}</li>
                ))}
              </ul>
            ) : (
              "Nada foi gravado. Verifique o arquivo e tente novamente."
            )}
          </AvisoEstado>
        ) : null}

        {divergencias.length > 0 ? (
          <AvisoEstado
            variante="alerta"
            titulo="O motor recalculou os valores derivados do arquivo"
          >
            <ul className="list-disc space-y-1 pl-4">
              {divergencias.map((divergencia) => (
                <li key={divergencia.campo}>
                  {divergencia.rotulo}: arquivo {divergencia.valorArquivo} → motor{" "}
                  {divergencia.valorMotor}
                </li>
              ))}
            </ul>
          </AvisoEstado>
        ) : null}

        {avisos.length > 0 ? (
          <AvisoEstado variante="info" titulo="Observações da importação">
            <ul className="list-disc space-y-1 pl-4">
              {avisos.map((aviso) => (
                <li key={aviso}>{aviso}</li>
              ))}
            </ul>
          </AvisoEstado>
        ) : null}

        {mensagem ? (
          <AvisoEstado variante="sucesso" titulo="Importação concluída">
            {mensagem}
          </AvisoEstado>
        ) : null}
      </div>

      <ModalConfirmacao
        idBase="importar-conflito"
        aberto={pendente !== null}
        titulo="Esta ficha já existe neste dispositivo"
        descricao={
          pendente
            ? `Já existe uma ficha com o identificador do arquivo ("${pendente.nome}"). Escolha como importar: nada é substituído sem a sua confirmação.`
            : ""
        }
        rotuloConfirmar="Importar como cópia (novo ID)"
        rotuloCancelar="Cancelar"
        focoInicial="confirmar"
        carregando={ocupado}
        onConfirmar={() => {
          void resolverConflito("nova-copia");
        }}
        onCancelar={() => setPendente(null)}
        children={
          <p className="text-xs leading-relaxed text-muted-foreground">
            “Substituir” descarta a versão salva neste navegador. “Cópia” mantém as duas fichas.
          </p>
        }
        acoesExtras={
          <Botao
            variante="perigo"
            onClick={() => {
              void resolverConflito("substituir");
            }}
            disabled={ocupado}
          >
            Substituir ficha existente
          </Botao>
        }
      />
    </div>
  );
}
