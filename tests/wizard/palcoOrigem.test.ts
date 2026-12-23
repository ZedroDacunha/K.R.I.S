import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { EtapaOrigem } from "@/components/wizard/EtapaOrigem";
import {
  aplicarOrigemPersonalizada,
  aplicarOrigemPronta,
  criarRascunhoInicial,
} from "@/components/wizard/estadoWizard";
import type { RascunhoAgente } from "@/components/wizard/estadoWizard";
import { ORIGENS_OP_1E, buscarOrigemPorId } from "@/lib/regras/origens";

/**
 * O palco é um componente de cliente, mas renderiza no servidor também (a
 * página `/agentes/novo` é pré-renderizada). Estes testes garantem que o
 * carrossel monta sem tocar em `window`/`document` e que os textos principais
 * aparecem — sem depender de jsdom.
 */
function montar(rascunho: RascunhoAgente = criarRascunhoInicial()): string {
  return renderToStaticMarkup(
    createElement(EtapaOrigem, { rascunho, atualizar: () => undefined })
  );
}

describe("palco de origem — renderização", () => {
  it("abre na primeira origem e mostra o palco completo", () => {
    const html = montar();

    expect(html).toContain("palco-origem");
    expect(html).toContain("Acadêmico");
    expect(html).toContain("01 / 26");
    expect(html).toContain("2d20: 2–8");
    expect(html).toContain("p. 16");
    expect(html).toContain("Perícias treinadas");
    expect(html).toContain("Saber é Poder");
    expect(html).toContain("Sortear (2d20)");
    expect(html).toContain("Ver todas");
    expect(html).toContain("Selecionar e continuar");
    // Setas com área de toque e rótulos acessíveis.
    expect(html).toContain("Origem anterior");
    expect(html).toContain("Próxima origem");
  });

  it("mostra o histórico do Acadêmico, não só a linha de sabor", () => {
    const html = montar();

    expect(html).toContain("pesquisador ou professor universitário");
    expect(html).toContain("chamaram a atenção da Ordo Realitas");
  });

  it("carrega a arte real do Acadêmico (fundo + personagem do manifesto)", () => {
    const html = montar();

    expect(html).toContain('src="/origens/fundos/academico.jpg"');
    expect(html).toContain('src="/origens/personagens/academico.webp"');
    // Alt descritivo vindo do manifesto, não um "img" decorativo vazio.
    expect(html).toContain("paletó de tweed surrado");
    // Enquadramento e acento declarados no manifesto.
    expect(html).toContain("object-position:center 45%");
    expect(html).toContain("object-position:bottom center");
    expect(html).toContain("rgba(214, 158, 76");
  });

  it("não deixa nenhuma origem do catálogo cair na silhueta (zero 404)", () => {
    // Série completa: cada uma das 26 origens requisita fundo e recorte reais.
    for (const origem of ORIGENS_OP_1E) {
      const html = montar(aplicarOrigemPronta(criarRascunhoInicial(), origem));

      expect(html, `${origem.id}: palco sem fundo`).toContain(
        `src="/origens/fundos/${origem.id}.jpg"`
      );
      expect(html, `${origem.id}: palco sem recorte`).toContain(
        `src="/origens/personagens/${origem.id}.webp"`
      );
    }
  });

  it("carrega a arte do Agente de Saúde com o brilho próprio do fundo", () => {
    const medico = buscarOrigemPorId("agente_de_saude")!;
    const html = montar(aplicarOrigemPronta(criarRascunhoInicial(), medico));

    expect(html).toContain('src="/origens/fundos/agente_de_saude.jpg"');
    expect(html).toContain('src="/origens/personagens/agente_de_saude.webp"');
    expect(html).toContain("colete tático");
    expect(html).toContain("treinado no atendimento e cuidado de pessoas");
    // Recorte real no lugar da silhueta.
    expect(html).not.toContain(">AS</span>");
    expect(html).toContain("object-position:center 50%");
    expect(html).toContain("object-position:bottom center");
    expect(html).toContain("rgba(124, 190, 178");
    // Luz própria do fundo escuro, sem perder blur nem dessaturação.
    expect(html).toContain("filter:blur(5px) brightness(0.85) saturate(0.85)");
  });

  it("abre direto na origem já escolhida (busca por origemId)", () => {
    const desgarrado = buscarOrigemPorId("desgarrado")!;
    const html = montar(aplicarOrigemPronta(criarRascunhoInicial(), desgarrado));

    expect(html).toContain("Desgarrado");
    expect(html).toContain("09 / 26");
    expect(html).toContain("Calejado");
    expect(html).toContain("Fortitude");
    expect(html).toContain("Sobrevivência");
    expect(html).toContain("escolhida");
  });

  it("mostra o Amnésico com escolha livre de perícias", () => {
    const amnesico = buscarOrigemPorId("amnesico")!;
    const html = montar(aplicarOrigemPronta(criarRascunhoInicial(), amnesico));

    expect(html).toContain("Amnésico");
    expect(html).toContain("03 / 26");
    expect(html).toContain("2 à escolha");
    expect(html).toContain("Vislumbres do Passado");
  });

  it("carrega a arte e o histórico do Amnésico", () => {
    const amnesico = buscarOrigemPorId("amnesico")!;
    const html = montar(aplicarOrigemPronta(criarRascunhoInicial(), amnesico));

    expect(html).toContain('src="/origens/fundos/amnesico.jpg"');
    expect(html).toContain('src="/origens/personagens/amnesico.webp"');
    expect(html).toContain("crachá pendurado no pescoço");
    expect(html).toContain("hoje a Ordem é a única família que conhece");
    // Mecânica não entra no parágrafo: perícias e poder já têm bloco próprio.
    expect(html).not.toContain("Duas à escolha do mestre");
    expect(html).toContain("filter:blur(5px) brightness(0.95) saturate(0.85)");
  });

  it("lista o impacto automático da origem para o jogador", () => {
    const policial = buscarOrigemPorId("policial")!;
    const html = montar(aplicarOrigemPronta(criarRascunhoInicial(), policial));

    expect(html).toContain("Patrulha");
    expect(html).toContain("+2 Defesa");
  });

  it("carrega a arte e o histórico do Artista", () => {
    const artista = buscarOrigemPorId("artista")!;
    const html = montar(aplicarOrigemPronta(criarRascunhoInicial(), artista));

    expect(html).toContain('src="/origens/fundos/artista.jpg"');
    expect(html).toContain('src="/origens/personagens/artista.webp"');
    expect(html).toContain("câmera analógica pendurada a tiracolo");
    expect(html).toContain("a Ordem sabe que tem um lado mais sombrio");
    expect(html).toContain("Magnum Opus");
    expect(html).toContain("filter:blur(5px) brightness(0.9) saturate(0.85)");
  });

  it("carrega a arte e o histórico do Atleta", () => {
    const atleta = buscarOrigemPorId("atleta")!;
    const html = montar(aplicarOrigemPronta(criarRascunhoInicial(), atleta));

    expect(html).toContain('src="/origens/fundos/atleta.jpg"');
    expect(html).toContain('src="/origens/personagens/atleta.webp"');
    expect(html).toContain("mão enfaixada");
    expect(html).toContain("algum evento relacionado ao Outro Lado");
    expect(html).toContain("110%");
    // Ginásio escuro: o manifesto levanta a luz até 1.0.
    expect(html).toContain("filter:blur(5px) brightness(1) saturate(0.85)");
  });

  it("carrega a arte e o histórico do Chef", () => {
    const chef = buscarOrigemPorId("chef")!;
    const html = montar(aplicarOrigemPronta(criarRascunhoInicial(), chef));

    expect(html).toContain('src="/origens/fundos/chef.jpg"');
    expect(html).toContain('src="/origens/personagens/chef.webp"');
    expect(html).toContain("concha na mão");
    expect(html).toContain("os outros agentes adoram quando você vai para a missão");
    expect(html).toContain("Ingrediente Secreto");
    expect(html).toContain("Cozinheiro");
    expect(html).toContain("filter:blur(5px) brightness(0.85) saturate(0.85)");
  });

  it("carrega a arte e o histórico do Criminoso", () => {
    const criminoso = buscarOrigemPorId("criminoso")!;
    const html = montar(aplicarOrigemPronta(criarRascunhoInicial(), criminoso));

    expect(html).toContain('src="/origens/fundos/criminoso.jpg"');
    expect(html).toContain('src="/origens/personagens/criminoso.webp"');
    expect(html).toContain("estojo de gazuas");
    expect(html).toContain("recrutar seus talentos");
    expect(html).toContain("O Crime Compensa");
    expect(html).toContain("filter:blur(5px) brightness(0.9) saturate(0.85)");
  });

  it("carrega a arte e o histórico do Cultista Arrependido", () => {
    const cultista = buscarOrigemPorId("cultista_arrependido")!;
    const html = montar(aplicarOrigemPronta(criarRascunhoInicial(), cultista));

    expect(html).toContain('src="/origens/fundos/cultista_arrependido.jpg"');
    expect(html).toContain('src="/origens/personagens/cultista_arrependido.webp"');
    expect(html).toContain("xale vinho");
    expect(html).toContain("carregue para sempre traços de sua vida pregressa");
    expect(html).toContain("Traços do Outro Lado");
    // O bônus negativo (metade da Sanidade) precisa aparecer no palco.
    expect(html).toMatch(/Sanidade/);
    expect(html).toContain("filter:blur(5px) brightness(1) saturate(0.85)");
  });

  it("carrega a arte e o histórico do Desgarrado", () => {
    const desgarrado = buscarOrigemPorId("desgarrado")!;
    const html = montar(aplicarOrigemPronta(criarRascunhoInicial(), desgarrado));

    expect(html).toContain('src="/origens/fundos/desgarrado.jpg"');
    expect(html).toContain('src="/origens/personagens/desgarrado.webp"');
    expect(html).toContain("lamparina de querosene");
    expect(html).toContain("a vida sem os confortos modernos o deixou mais forte");
    expect(html).toContain("Calejado");
    expect(html).toContain("filter:blur(5px) brightness(0.9) saturate(0.85)");
  });

  it("carrega a arte e o histórico do Engenheiro", () => {
    const engenheiro = buscarOrigemPorId("engenheiro")!;
    const html = montar(aplicarOrigemPronta(criarRascunhoInicial(), engenheiro));

    expect(html).toContain('src="/origens/fundos/engenheiro.jpg"');
    expect(html).toContain('src="/origens/personagens/engenheiro.webp"');
    expect(html).toContain("chave de fenda na mão");
    expect(html).toContain("inventor de garagem");
    expect(html).toContain("Ferramenta Favorita");
    expect(html).toContain("filter:blur(5px) brightness(0.85) saturate(0.85)");
  });

  it("carrega a arte e o histórico do Executivo", () => {
    const executivo = buscarOrigemPorId("executivo")!;
    const html = montar(aplicarOrigemPronta(criarRascunhoInicial(), executivo));

    expect(html).toContain('src="/origens/fundos/executivo.jpg"');
    expect(html).toContain('src="/origens/personagens/executivo.webp"');
    expect(html).toContain("gravata vinho");
    expect(html).toContain("Talvez toda a corporação fosse fachada para um culto");
    // Mecânica não entra no parágrafo: perícias e poder já têm bloco próprio.
    expect(html).not.toContain("Diplomacia e Profissão");
    expect(html).toContain("Processo Otimizado");
    // Única origem da série com fundo levantado acima do neutro.
    expect(html).toContain("filter:blur(5px) brightness(1.25) saturate(0.85)");
    expect(html).toContain("rgba(158, 72, 76");
  });

  it("carrega a arte e o histórico da Magnata", () => {
    const magnata = buscarOrigemPorId("magnata")!;
    const html = montar(aplicarOrigemPronta(criarRascunhoInicial(), magnata));

    expect(html).toContain('src="/origens/fundos/magnata.jpg"');
    expect(html).toContain('src="/origens/personagens/magnata.webp"');
    expect(html).toContain("luvas e chaves na mão");
    expect(html).toContain("herdeiro de uma família antiga ligada ao oculto");
    expect(html).toContain("Patrocinador da Ordem");
    // Segunda origem com fundo acima do neutro, e a mais clara da série.
    expect(html).toContain("filter:blur(5px) brightness(1.3) saturate(0.85)");
    expect(html).toContain("rgba(226, 198, 146");
  });

  it("carrega a arte e o histórico do Investigador", () => {
    const investigador = buscarOrigemPorId("investigador")!;
    const html = montar(aplicarOrigemPronta(criarRascunhoInicial(), investigador));

    expect(html).toContain('src="/origens/fundos/investigador.jpg"');
    expect(html).toContain('src="/origens/personagens/investigador.webp"');
    expect(html).toContain("luvas de nitrila");
    expect(html).toContain("como um perito forense ou policial federal");
    expect(html).toContain("Faro para Pistas");
    // Sem repetir a mecânica dentro do parágrafo.
    expect(html).not.toContain("Investigação e Percepção");
    expect(html).toContain("filter:blur(5px) brightness(1.05) saturate(0.85)");
    expect(html).toContain("rgba(86, 130, 148");
  });

  it("carrega a arte e o histórico do Lutador", () => {
    const lutador = buscarOrigemPorId("lutador")!;
    const html = montar(aplicarOrigemPronta(criarRascunhoInicial(), lutador));

    expect(html).toContain('src="/origens/fundos/lutador.jpg"');
    expect(html).toContain('src="/origens/personagens/lutador.webp"');
    expect(html).toContain("luvas de boxe penduradas no ombro");
    expect(html).toContain("cresceu em um bairro perigoso onde aprendeu briga de rua");
    expect(html).toContain("Mão Pesada");
    // Sem repetir a mecânica dentro do parágrafo.
    expect(html).not.toContain("Luta e Reflexos");
    expect(html).toContain("filter:blur(5px) brightness(1.1) saturate(0.85)");
    expect(html).toContain("rgba(180, 78, 72");
  });

  it("carrega a arte e o histórico do Mercenário", () => {
    const mercenario = buscarOrigemPorId("mercenario")!;
    const html = montar(aplicarOrigemPronta(criarRascunhoInicial(), mercenario));

    expect(html).toContain('src="/origens/fundos/mercenario.jpg"');
    expect(html).toContain('src="/origens/personagens/mercenario.webp"');
    expect(html).toContain("fuzil atravessado no peito");
    expect(html).toContain("soldado de aluguel");
    expect(html).toContain("Posição de Combate");
    // Sem repetir a mecânica dentro do parágrafo.
    expect(html).not.toContain("Iniciativa e Intimidação");
    expect(html).toContain("filter:blur(5px) brightness(1.1) saturate(0.85)");
    expect(html).toContain("rgba(124, 132, 86");
  });

  it("carrega a arte e o histórico do Militar", () => {
    const militar = buscarOrigemPorId("militar")!;
    const html = montar(aplicarOrigemPronta(criarRascunhoInicial(), militar));

    expect(html).toContain('src="/origens/fundos/militar.jpg"');
    expect(html).toContain('src="/origens/personagens/militar.webp"');
    expect(html).toContain("protetor auricular no pescoço");
    expect(html).toContain("Acostumado a obedecer ordens e partir em missões");
    expect(html).toContain("Para Bellum");
    // Sem repetir a mecânica dentro do parágrafo.
    expect(html).not.toContain("Pontaria e Tática");
    expect(html).toContain("filter:blur(5px) brightness(1) saturate(0.85)");
    expect(html).toContain("rgba(176, 200, 190");
  });

  it("carrega a arte e o histórico do Operário", () => {
    const operario = buscarOrigemPorId("operario")!;
    const html = montar(aplicarOrigemPronta(criarRascunhoInicial(), operario));

    expect(html).toContain('src="/origens/fundos/operario.jpg"');
    expect(html).toContain('src="/origens/personagens/operario.webp"');
    expect(html).toContain("capacete amarelo na mão");
    expect(html).toContain("foi confrontada de alguma forma pelo paranormal");
    expect(html).toContain("Ferramenta de Trabalho");
    // Sem repetir a mecânica dentro do parágrafo.
    expect(html).not.toContain("Fortitude e Profissão");
    expect(html).toContain("filter:blur(5px) brightness(1.05) saturate(0.85)");
    expect(html).toContain("rgba(220, 186, 62");
  });

  it("carrega a arte e o histórico do Policial", () => {
    const policial = buscarOrigemPorId("policial")!;
    const html = montar(aplicarOrigemPronta(criarRascunhoInicial(), policial));

    expect(html).toContain('src="/origens/fundos/policial.jpg"');
    expect(html).toContain('src="/origens/personagens/policial.webp"');
    expect(html).toContain("lanterna erguida em uma mão");
    expect(html).toContain("se deparou com um caso paranormal");
    expect(html).toContain("Patrulha");
    // Sem repetir a mecânica dentro do parágrafo.
    expect(html).not.toContain("Percepção e Pontaria");
    expect(html).toContain("filter:blur(5px) brightness(1.05) saturate(0.85)");
    expect(html).toContain("rgba(206, 70, 64");
  });

  it("carrega a arte e o histórico do Religioso", () => {
    const religioso = buscarOrigemPorId("religioso")!;
    const html = montar(aplicarOrigemPronta(criarRascunhoInicial(), religioso));

    expect(html).toContain('src="/origens/fundos/religioso.jpg"');
    expect(html).toContain('src="/origens/personagens/religioso.webp"');
    expect(html).toContain("terço entre os dedos");
    expect(html).toContain("Independentemente da religião que pratica");
    expect(html).toContain("Acalentar");
    // Sem repetir a mecânica dentro do parágrafo.
    expect(html).not.toContain("Religião e Vontade");
    expect(html).toContain("filter:blur(5px) brightness(1.05) saturate(0.85)");
    expect(html).toContain("rgba(156, 164, 190");
  });

  it("carrega a arte e o histórico do Servidor Público", () => {
    const servidor = buscarOrigemPorId("servidor_publico")!;
    const html = montar(aplicarOrigemPronta(criarRascunhoInicial(), servidor));

    expect(html).toContain('src="/origens/fundos/servidor_publico.jpg"');
    expect(html).toContain('src="/origens/personagens/servidor_publico.webp"');
    expect(html).toContain("molho de chaves na mão");
    expect(html).toContain("o prefeito era um cultista");
    expect(html).toContain("Espírito Cívico");
    // Sem repetir a mecânica dentro do parágrafo.
    expect(html).not.toContain("Intuição e Vontade");
    expect(html).toContain("filter:blur(5px) brightness(0.9) saturate(0.85)");
    expect(html).toContain("rgba(112, 160, 88");
  });

  it("carrega a arte e o histórico do Teórico da Conspiração", () => {
    const teorico = buscarOrigemPorId("teorico_da_conspiracao")!;
    const html = montar(aplicarOrigemPronta(criarRascunhoInicial(), teorico));

    expect(html).toContain('src="/origens/fundos/teorico_da_conspiracao.jpg"');
    expect(html).toContain('src="/origens/personagens/teorico_da_conspiracao.webp"');
    expect(html).toContain("medidor de campo eletromagnético");
    expect(html).toContain("Reptilianos ocupam importantes cargos públicos");
    expect(html).toContain("Eu Já Sabia");
    // Sem repetir a mecânica dentro do parágrafo.
    expect(html).not.toContain("Investigação e Ocultismo");
    expect(html).toContain("filter:blur(5px) brightness(1.05) saturate(0.85)");
    expect(html).toContain("rgba(133, 168, 162");
  });

  it("carrega a arte e o histórico do TI", () => {
    const ti = buscarOrigemPorId("ti")!;
    const html = montar(aplicarOrigemPronta(criarRascunhoInicial(), ti));

    expect(html).toContain('src="/origens/fundos/ti.jpg"');
    expect(html).toContain('src="/origens/personagens/ti.webp"');
    expect(html).toContain("pendrive com cabo na mão");
    expect(html).toContain("“o cara da T.I.”");
    expect(html).toContain("Motor de Busca");
    // Sem repetir a mecânica dentro do parágrafo.
    expect(html).not.toContain("Investigação e Tecnologia");
    expect(html).toContain("filter:blur(5px) brightness(1.05) saturate(0.85)");
    expect(html).toContain("rgba(106, 176, 200");
  });

  it("carrega a arte e o histórico do Trabalhador Rural", () => {
    const trabalhador = buscarOrigemPorId("trabalhador_rural")!;
    const html = montar(aplicarOrigemPronta(criarRascunhoInicial(), trabalhador));

    expect(html).toContain('src="/origens/fundos/trabalhador_rural.jpg"');
    expect(html).toContain('src="/origens/personagens/trabalhador_rural.webp"');
    expect(html).toContain("lampião aceso na mão");
    expect(html).toContain("história de fantasmas ao redor da fogueira");
    expect(html).toContain("Desbravador");
    // Sem repetir a mecânica dentro do parágrafo.
    expect(html).not.toContain("Adestramento e Sobrevivência");
    expect(html).toContain("filter:blur(5px) brightness(1.2) saturate(0.85)");
    expect(html).toContain("rgba(214, 132, 52");
  });

  it("carrega a arte e o histórico do Trambiqueiro", () => {
    const trambiqueiro = buscarOrigemPorId("trambiqueiro")!;
    const html = montar(aplicarOrigemPronta(criarRascunhoInicial(), trambiqueiro));

    expect(html).toContain('src="/origens/fundos/trambiqueiro.jpg"');
    expect(html).toContain('src="/origens/personagens/trambiqueiro.webp"');
    expect(html).toContain("moeda de ouro entre os dedos");
    expect(html).toContain("enganou a pessoa errada");
    expect(html).toContain("Impostor");
    // Sem repetir a mecânica dentro do parágrafo.
    expect(html).not.toContain("Crime e Enganação");
    expect(html).toContain("filter:blur(5px) brightness(1.15) saturate(0.85)");
    expect(html).toContain("rgba(74, 138, 88");
  });

  it("carrega a arte e o histórico do Universitário", () => {
    const universitario = buscarOrigemPorId("universitario")!;
    const html = montar(aplicarOrigemPronta(criarRascunhoInicial(), universitario));

    expect(html).toContain('src="/origens/fundos/universitario.jpg"');
    expect(html).toContain('src="/origens/personagens/universitario.webp"');
    expect(html).toContain("tomo de couro sob o braço");
    expect(html).toContain("um livro amaldiçoado na antiga biblioteca do campus");
    expect(html).toContain("Dedicação");
    // Sem repetir a mecânica dentro do parágrafo.
    expect(html).not.toContain("Atualidades e Investigação");
    expect(html).toContain("filter:blur(5px) brightness(1.15) saturate(0.85)");
    expect(html).toContain("rgba(112, 78, 58");
  });

  it("carrega a arte e o histórico da Vítima", () => {
    const vitima = buscarOrigemPorId("vitima")!;
    const html = montar(aplicarOrigemPronta(criarRascunhoInicial(), vitima));

    expect(html).toContain('src="/origens/fundos/vitima.jpg"');
    expect(html).toContain('src="/origens/personagens/vitima.webp"');
    expect(html).toContain("bússola pendurada no peito");
    expect(html).toContain("sequestrado para ser sacrificado");
    expect(html).toContain("Cicatrizes Psicológicas");
    // Sem repetir a mecânica dentro do parágrafo.
    expect(html).not.toContain("Reflexos e Vontade");
    expect(html).toContain("filter:blur(5px) brightness(1.15) saturate(0.85)");
    expect(html).toContain("rgba(150, 158, 166");
  });

  it("cai no formulário próprio quando a origem é personalizada", () => {
    const html = montar(aplicarOrigemPersonalizada(criarRascunhoInicial()));

    expect(html).toContain("Origem personalizada");
    expect(html).toContain("Criar a própria origem");
    expect(html).toContain("Perícia treinada 1");
    expect(html).toContain("Perícia treinada 2");
    expect(html).toContain("Voltar à seleção visual");
    // Sem o palco quando está no modo homebrew.
    expect(html).not.toContain("Sortear (2d20)");
  });
});
