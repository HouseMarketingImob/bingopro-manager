import { jsPDF } from "jspdf";
import { COLUNAS, linhasDoEvento, matrizDaCartela } from "@/lib/bingo";
import { desenharVerso } from "@/lib/exportar";

const FONTE = "helvetica";

function nomeArquivo(titulo) {
  return String(titulo || "cartelas")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9-_ ]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .toLowerCase();
}

function carregarImagem(url) {
  return fetch(url, { mode: "cors" })
    .then((resposta) => {
      if (!resposta.ok) throw new Error("falha ao baixar");
      return resposta.blob();
    })
    .then(
      (blob) =>
        new Promise((resolve, reject) => {
          const leitor = new FileReader();
          leitor.onload = () => {
            const img = new Image();
            img.onload = () =>
              resolve({
                dataUrl: leitor.result,
                largura: img.naturalWidth,
                altura: img.naturalHeight,
                formato: blob.type.includes("png") ? "PNG" : "JPEG",
              });
            img.onerror = reject;
            img.src = leitor.result;
          };
          leitor.onerror = reject;
          leitor.readAsDataURL(blob);
        }),
    );
}

function desenharBarras(doc, codigo, x, y, largura, altura, rgb) {
  const barras = String(codigo || "0")
    .split("")
    .flatMap((char, indice) => {
      const base = char.charCodeAt(0) + indice;
      return [1 + (base % 3), 1 + ((base >> 2) % 2), 1 + ((base >> 4) % 3)];
    });
  const unidades = barras.reduce((soma, peso) => soma + peso + 1, 0);
  const unidade = largura / unidades;
  let cx = x;
  doc.setFillColor(rgb[0], rgb[1], rgb[2]);
  barras.forEach((peso, indice) => {
    const larguraBarra = peso * unidade;
    if (indice % 2 === 0) doc.rect(cx, y, larguraBarra, altura, "F");
    cx += larguraBarra + unidade;
  });
}

function desenharCartela(doc, { x, y, largura, altura, cartela, premio, posicao, rgb, mapaImagens }) {
  const interno = 1.5;
  doc.setDrawColor(rgb[0], rgb[1], rgb[2]);
  doc.setLineWidth(0.3);
  doc.roundedRect(x, y, largura, altura, 1.6, 1.6);

  doc.setFont(FONTE, "bold");
  doc.setFontSize(5.2);
  doc.setTextColor(rgb[0], rgb[1], rgb[2]);
  doc.text(`${posicao}º JOGO`, x + interno, y + 3.2);
  doc.setTextColor(80);
  doc.text(String(cartela.identificador), x + largura - interno, y + 3.2, { align: "right" });

  const larguraGrid = largura - interno * 2;
  const larguraCelula = larguraGrid / 5;
  const alturaLetra = 4.6;
  const topoLetras = y + 4.4;

  COLUNAS.forEach((coluna, i) => {
    doc.setFillColor(rgb[0], rgb[1], rgb[2]);
    doc.rect(x + interno + i * larguraCelula, topoLetras, larguraCelula, alturaLetra, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(6.6);
    doc.text(coluna.letra, x + interno + i * larguraCelula + larguraCelula / 2, topoLetras + alturaLetra / 2 + 1.1, {
      align: "center",
    });
  });

  const alturaPremio = 10.5;
  const topoGrid = topoLetras + alturaLetra + 0.7;
  const alturaCelula = (y + altura - alturaPremio - topoGrid - 1) / 5;
  const tamanho = Math.max(5, Math.min(11, alturaCelula * 1.05));
  const linhas = matrizDaCartela(cartela);

  linhas.forEach((linha, r) => {
    linha.forEach((valor, c) => {
      const cx = x + interno + c * larguraCelula;
      const cy = topoGrid + r * alturaCelula;
      doc.setDrawColor(200, 200, 200);
      doc.setLineWidth(0.15);
      doc.rect(cx, cy, larguraCelula, alturaCelula);
      if (valor === null) return;
      doc.setFont(FONTE, "bold");
      doc.setFontSize(tamanho);
      doc.setTextColor(20);
      doc.text(String(valor), cx + larguraCelula / 2, cy + alturaCelula / 2 + tamanho * 0.16, { align: "center" });
    });
  });

  const basePremio = y + altura - alturaPremio;
  const arte = premio?.imagem_url ? mapaImagens[premio.imagem_url] : null;
  let centroTexto = x + largura / 2;
  let limiteTexto = largura - interno * 2;

  if (arte) {
    const maxAltura = alturaPremio - 2.5;
    const maxLargura = largura * 0.28;
    const escala = Math.min(maxLargura / arte.largura, maxAltura / arte.altura);
    const larguraArte = arte.largura * escala;
    const alturaArte = arte.altura * escala;
    doc.addImage(arte.dataUrl, arte.formato, x + interno + 1, basePremio + 1, larguraArte, alturaArte);
    centroTexto = x + interno + 1 + larguraArte + (largura - interno * 2 - larguraArte - 2) / 2;
    limiteTexto = largura - interno * 2 - larguraArte - 2;
  }

  doc.setFont(FONTE, "bold");
  doc.setFontSize(6.4);
  doc.setTextColor(rgb[0], rgb[1], rgb[2]);
  const tituloPremio = `${posicao}º ${premio?.nome || "Boa sorte"}`.toUpperCase();
  doc.text(tituloPremio.slice(0, 60), centroTexto, basePremio + 4.4, { align: "center", maxWidth: limiteTexto });
  if (premio?.valor) {
    doc.setFont(FONTE, "normal");
    doc.setFontSize(5.4);
    doc.setTextColor(90);
    doc.text(String(premio.valor).slice(0, 40), centroTexto, basePremio + 7.8, { align: "center", maxWidth: limiteTexto });
  }
}

// PDF no modelo do talão: A4 com 5 cartelas (2-1-2), prêmios e canhoto.
export async function exportarFolhasTicketPDF({ cartelas = [], evento, premios = [], modelo = {}, titulo = "Cartelas", verso = null }) {
  if (!cartelas.length) return;

  const mapaImagens = {};
  const urls = [
    ...premios.map((p) => p?.imagem_url),
    modelo.logo_url,
    ...((verso && verso.ativo && verso.imagens) || []),
  ].filter(Boolean);
  if (urls.length) {
    const carregadas = await Promise.all(urls.map((url) => carregarImagem(url).catch(() => null)));
    urls.forEach((url, indice) => {
      if (carregadas[indice]) mapaImagens[url] = carregadas[indice];
    });
  }

  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const largura = doc.internal.pageSize.getWidth();
  const altura = doc.internal.pageSize.getHeight();
  const margem = 6;
  const cor = modelo.cor_primaria || "#111111";
  const rgb = [
    parseInt(cor.slice(1, 3), 16) || 17,
    parseInt(cor.slice(3, 5), 16) || 17,
    parseInt(cor.slice(5, 7), 16) || 17,
  ];
  const info = linhasDoEvento(evento);
  const tituloFolha = modelo.cabecalho || evento?.nome || "SORTE ARENA";

  const folhas = [];
  for (let i = 0; i < cartelas.length; i += 5) folhas.push(cartelas.slice(i, i + 5));

  folhas.forEach((grupo, indiceFolha) => {
    if (indiceFolha > 0) doc.addPage();

    let tituloX = margem;
    const logo = modelo.logo_url ? mapaImagens[modelo.logo_url] : null;
    if (logo) {
      const escala = Math.min(10 / logo.altura, 24 / logo.largura);
      const larguraLogo = logo.largura * escala;
      const alturaLogo = logo.altura * escala;
      doc.addImage(logo.dataUrl, logo.formato, margem, margem, larguraLogo, alturaLogo);
      tituloX = margem + larguraLogo + 2;
    }

    doc.setFont(FONTE, "bold");
    doc.setFontSize(11);
    doc.setTextColor(rgb[0], rgb[1], rgb[2]);
    doc.text(tituloFolha.toUpperCase().slice(0, 48), tituloX, margem + 4.5);
    doc.setFont(FONTE, "normal");
    doc.setFontSize(6.6);
    doc.setTextColor(70);
    info.slice(0, 2).forEach((linha, indice) => {
      doc.text(String(linha).slice(0, 110), tituloX, margem + 9 + indice * 3.2);
    });

    doc.setDrawColor(rgb[0], rgb[1], rgb[2]);
    doc.setLineWidth(0.4);
    doc.circle(largura - margem - 5, margem + 4.5, 4.5);
    doc.setFont(FONTE, "bold");
    doc.setFontSize(9);
    doc.setTextColor(rgb[0], rgb[1], rgb[2]);
    doc.text(String(indiceFolha + 1), largura - margem - 5, margem + 6, { align: "center" });

    doc.setLineWidth(0.6);
    doc.line(margem, margem + 14.5, largura - margem, margem + 14.5);

    const topoCards = margem + 18;
    const alturaRodape = 27;
    const alturaCards = altura - margem - alturaRodape - topoCards;
    const vao = 2.5;
    const alturaLinha = (alturaCards - vao * 2) / 3;
    const larguraCartela = (largura - margem * 2 - 3) / 2;
    const fileiras = [
      [0, 1],
      [2],
      [3, 4],
    ];

    fileiras.forEach((indices, linha) => {
      indices.forEach((indice, coluna) => {
        const cartela = grupo[indice];
        if (!cartela) return;
        const x = indices.length === 1 ? (largura - larguraCartela) / 2 : margem + coluna * (larguraCartela + 3);
        const y = topoCards + linha * (alturaLinha + vao);
        const posicao = linha === 0 ? coluna + 1 : linha === 1 ? 3 : 4 + coluna;
        desenharCartela(doc, {
          x,
          y,
          largura: larguraCartela,
          altura: alturaLinha,
          cartela,
          premio: premios[posicao - 1],
          posicao,
          rgb,
          mapaImagens,
        });
      });
    });

    const numero = grupo[0]?.identificador || "";
    const ultimo = grupo[grupo.length - 1]?.identificador || numero;
    const yRodape = altura - margem - alturaRodape + 6;

    doc.setDrawColor(rgb[0], rgb[1], rgb[2]);
    doc.setLineWidth(0.3);
    doc.line(margem, yRodape - 4, largura - margem, yRodape - 4);

    doc.setFont(FONTE, "normal");
    doc.setFontSize(5.2);
    doc.setTextColor(110);
    doc.text("NUMERO", margem, yRodape - 0.5);
    doc.setFont(FONTE, "bold");
    doc.setFontSize(11);
    doc.setTextColor(rgb[0], rgb[1], rgb[2]);
    doc.text(numero, margem, yRodape + 4.5);

    desenharBarras(doc, numero, largura - margem - 40, yRodape - 1, 40, 6, rgb);

    if (typeof doc.setLineDashPattern === "function") doc.setLineDashPattern([1.4, 1.4], 0);
    doc.setLineWidth(0.3);
    doc.line(margem, yRodape + 9, largura - margem, yRodape + 9);
    if (typeof doc.setLineDashPattern === "function") doc.setLineDashPattern([], 0);

    const stubY = yRodape + 13;
    doc.setFont(FONTE, "bold");
    doc.setFontSize(6);
    doc.setTextColor(rgb[0], rgb[1], rgb[2]);
    doc.text(tituloFolha.toUpperCase().slice(0, 60), margem, stubY);

    doc.setFont(FONTE, "normal");
    doc.setFontSize(6.4);
    doc.setTextColor(60);
    doc.text("NOME:", margem, stubY + 6);
    doc.setDrawColor(160, 160, 160);
    doc.setLineWidth(0.2);
    doc.line(margem + 10, stubY + 6.4, margem + 112, stubY + 6.4);
    doc.text("ENDEREÇO:", margem, stubY + 12);
    doc.line(margem + 17, stubY + 12.4, margem + 130, stubY + 12.4);

    doc.setFont(FONTE, "normal");
    doc.setFontSize(5.2);
    doc.setTextColor(110);
    doc.text(`Cartelas ${numero} a ${ultimo}`, largura - margem, stubY + 6, { align: "right" });
    doc.setFont(FONTE, "bold");
    doc.setFontSize(8);
    doc.setTextColor(rgb[0], rgb[1], rgb[2]);
    doc.text(numero, largura - margem, stubY + 12, { align: "right" });

    if (verso && verso.ativo) {
      doc.addPage();
      desenharVerso(doc, {
        largura,
        altura,
        margem,
        rgb,
        modelo,
        patrocinadores: verso.patrocinadores || [],
        imagens: verso.imagens || [],
        mapaImagens,
        anuncios: verso.anuncios || 4,
      });
    }
  });

  doc.save(`${nomeArquivo(titulo)}.pdf`);
}