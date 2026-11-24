import { jsPDF } from "jspdf";
import { COLUNAS, matrizDaCartela } from "@/lib/bingo";

function baixar(blob, nome) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = nome;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

const arquivo = (titulo) =>
  titulo
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export function exportarCSV({ titulo, colunas, linhas }) {
  const escapar = (valor) => `"${String(valor ?? "").replace(/"/g, '""')}"`;
  const conteudo = [
    colunas.map((c) => escapar(c.label)).join(";"),
    ...linhas.map((linha) => colunas.map((c) => escapar(linha[c.key])).join(";")),
  ].join("\r\n");
  baixar(new Blob([`\ufeff${conteudo}`], { type: "text/csv;charset=utf-8;" }), `${arquivo(titulo)}.csv`);
}

export function exportarTabelaPDF({ titulo, subtitulo, colunas, linhas }) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const largura = doc.internal.pageSize.getWidth();
  const altura = doc.internal.pageSize.getHeight();
  const margem = 14;
  const larguraUtil = largura - margem * 2;
  const colWidth = larguraUtil / colunas.length;
  let y = margem;

  const cabecalho = () => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(15);
    doc.setTextColor(15);
    doc.text(titulo, margem, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(110);
    doc.text(subtitulo || `Emitido em ${new Date().toLocaleString("pt-BR")}`, margem, y);
    y += 7;
    doc.setFillColor(240, 242, 245);
    doc.rect(margem, y - 4, larguraUtil, 7, "F");
    doc.setTextColor(30);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    colunas.forEach((coluna, i) => {
      doc.text(String(coluna.label).slice(0, 24), margem + i * colWidth + 2, y);
    });
    y += 7;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
  };

  cabecalho();

  linhas.forEach((linha, indice) => {
    if (y > altura - 18) {
      doc.addPage();
      y = margem;
      cabecalho();
    }
    if (indice % 2 === 0) {
      doc.setFillColor(249, 250, 251);
      doc.rect(margem, y - 4, larguraUtil, 6, "F");
    }
    doc.setTextColor(35);
    colunas.forEach((coluna, i) => {
      const valor = String(linha[coluna.key] ?? "—");
      doc.text(valor.length > 30 ? `${valor.slice(0, 29)}…` : valor, margem + i * colWidth + 2, y);
    });
    y += 6;
  });

  if (linhas.length === 0) {
    doc.setTextColor(120);
    doc.text("Nenhum registro encontrado.", margem, y + 2);
  }

  doc.save(`${arquivo(titulo)}.pdf`);
}

// Baixa a arte do patrocinador para poder desenhá-la no PDF.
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

// Verso da folha: grade de áreas reservadas para anúncios de patrocinadores.
function desenharVerso(
  doc,
  { largura, altura, margem, rgb, modelo, patrocinadores = [], imagens = [], mapaImagens = {}, anuncios },
) {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(rgb[0], rgb[1], rgb[2]);
  doc.text(String(modelo.cabecalho || "BINGO ARENA").slice(0, 34), margem, margem + 4);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(120);
  doc.text("PATROCINADORES", largura - margem, margem + 4, { align: "right" });

  const total = Math.max(2, anuncios);
  const colunas = total >= 9 ? 3 : 2;
  const linhas = Math.ceil(total / colunas);
  const topo = margem + 12;
  const espaco = 6;
  const larguraUtil = largura - margem * 2;
  const larguraCelula = (larguraUtil - espaco * (colunas - 1)) / colunas;
  const alturaCelula = (altura - topo - margem - espaco * (linhas - 1)) / linhas;

  for (let i = 0; i < linhas * colunas; i += 1) {
    const x = margem + (i % colunas) * (larguraCelula + espaco);
    const y = topo + Math.floor(i / colunas) * (alturaCelula + espaco);
    doc.setDrawColor(rgb[0], rgb[1], rgb[2]);
    doc.setLineWidth(0.3);
    if (typeof doc.setLineDashPattern === "function") doc.setLineDashPattern([1.6, 1.6], 0);
    doc.roundedRect(x, y, larguraCelula, alturaCelula, 2, 2);
    if (typeof doc.setLineDashPattern === "function") doc.setLineDashPattern([], 0);

    const arte = imagens[i] ? mapaImagens[imagens[i]] : null;
    if (arte) {
      const escala = Math.min((larguraCelula - 3) / arte.largura, (alturaCelula - 3) / arte.altura);
      const larguraArte = arte.largura * escala;
      const alturaArte = arte.altura * escala;
      doc.addImage(
        arte.dataUrl,
        arte.formato,
        x + (larguraCelula - larguraArte) / 2,
        y + (alturaCelula - alturaArte) / 2,
        larguraArte,
        alturaArte,
      );
      continue;
    }

    const nome = patrocinadores[i];
    if (nome) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(rgb[0], rgb[1], rgb[2]);
      doc.text(String(nome).slice(0, 32), x + 4, y + 8);
    }
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.setTextColor(160);
    doc.text("Espaço para anúncio", x + larguraCelula / 2, y + alturaCelula / 2, { align: "center" });
  }
}

export async function exportarCartelasPDF({ cartelas, titulo = "Cartelas", modelo = {}, verso = null }) {
  if (!cartelas.length) return;
  const mapaImagens = {};
  if (verso && verso.ativo && verso.imagens && verso.imagens.length) {
    const carregadas = await Promise.all(verso.imagens.map((url) => carregarImagem(url).catch(() => null)));
    verso.imagens.forEach((url, indice) => {
      if (carregadas[indice]) mapaImagens[url] = carregadas[indice];
    });
  }
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const largura = doc.internal.pageSize.getWidth();
  const altura = doc.internal.pageSize.getHeight();
  const margem = 12;
  const larguraCartela = (largura - margem * 2 - 8) / 2;
  const alturaCartela = 96;
  const cor = modelo.cor_primaria || "#111111";
  const rgb = [parseInt(cor.slice(1, 3), 16) || 17, parseInt(cor.slice(3, 5), 16) || 17, parseInt(cor.slice(5, 7), 16) || 17];

  const folhas = [];
  for (let i = 0; i < cartelas.length; i += 2) folhas.push(cartelas.slice(i, i + 2));

  folhas.forEach((grupo, indiceFolha) => {
    if (indiceFolha > 0) doc.addPage();

    grupo.forEach((cartela, posicao) => {
    const x = margem + (posicao % 2) * (larguraCartela + 8);
    const y = margem + posicao * (alturaCartela + 10);
    const linhas = matrizDaCartela(cartela);
    const alturaCelula = (alturaCartela - 22) / 6;

    doc.setDrawColor(rgb[0], rgb[1], rgb[2]);
    doc.setLineWidth(0.4);
    doc.roundedRect(x, y, larguraCartela, alturaCartela, 2, 2);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(rgb[0], rgb[1], rgb[2]);
    doc.text(String(modelo.cabecalho || "BINGO ARENA").slice(0, 34), x + 3, y + 6);
    doc.setTextColor(20);
    doc.text(cartela.identificador, x + larguraCartela - 3, y + 6, { align: "right" });

    const larguraCelula = larguraCartela / 5;
    const topo = y + 9;

    COLUNAS.forEach((coluna, i) => {
      doc.setFillColor(rgb[0], rgb[1], rgb[2]);
      doc.rect(x + i * larguraCelula, topo, larguraCelula, alturaCelula, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(10);
      doc.text(coluna.letra, x + i * larguraCelula + larguraCelula / 2, topo + alturaCelula - 2.2, { align: "center" });
    });

    doc.setTextColor(20);
    linhas.forEach((linha, r) => {
      linha.forEach((valor, c) => {
        const cx = x + c * larguraCelula;
        const cy = topo + alturaCelula * (r + 1);
        doc.setDrawColor(190, 190, 190);
        doc.rect(cx, cy, larguraCelula, alturaCelula);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(valor === null ? 6 : 12);
        doc.text(valor === null ? "LIVRE" : String(valor), cx + larguraCelula / 2, cy + alturaCelula / 2 + 1.5, {
          align: "center",
        });
      });
    });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.5);
    doc.setTextColor(90);
    doc.text(String(modelo.rodape || "Boa sorte!").slice(0, 46), x + 3, y + alturaCartela - 2);
    doc.text(`Cartela ${cartela.identificador}`, x + larguraCartela - 3, y + alturaCartela - 2, { align: "right" });
    });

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

  doc.save(`${arquivo(titulo)}.pdf`);
}