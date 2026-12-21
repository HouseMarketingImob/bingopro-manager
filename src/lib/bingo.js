// Regras puras do bingo de 75 bolas, compartilhadas entre telas e servidor.

// A palavra das colunas é SORTE; `campo` guarda a chave usada na cartela (b, i, n, g, o).
export const COLUNAS = [
  { letra: "S", campo: "b", inicio: 1, cor: "#00F0FF" },
  { letra: "O", campo: "i", inicio: 16, cor: "#00E599" },
  { letra: "R", campo: "n", inicio: 31, cor: "#FFB020" },
  { letra: "T", campo: "g", inicio: 46, cor: "#A78BFA" },
  { letra: "E", campo: "o", inicio: 61, cor: "#FB7185" },
];

export const TODAS_AS_BOLAS = Array.from({ length: 75 }, (_, i) => i + 1);

// Distribuição das cartelas na folha A4 (colunas × linhas).
export const LAYOUT_FOLHA = {
  1: { colunas: 1, linhas: 1 },
  2: { colunas: 2, linhas: 1 },
  3: { colunas: 1, linhas: 3 },
  4: { colunas: 2, linhas: 2 },
  5: { colunas: 1, linhas: 5 },
  6: { colunas: 2, linhas: 3 },
  9: { colunas: 3, linhas: 3 },
};

export function letraDaBola(numero) {
  return COLUNAS[Math.min(4, Math.max(0, Math.floor((numero - 1) / 15)))].letra;
}

export function corDaBola(numero) {
  return COLUNAS[Math.min(4, Math.max(0, Math.floor((numero - 1) / 15)))].cor;
}

export function formatarBola(numero) {
  return String(numero).padStart(2, "0");
}

export const PADROES = [
  { id: "linha", label: "Linha horizontal" },
  { id: "coluna", label: "Linha vertical" },
  { id: "diagonal", label: "Diagonal" },
  { id: "quatro_cantos", label: "Quatro cantos" },
  { id: "cartela_cheia", label: "Cartela cheia" },
  { id: "personalizado", label: "Personalizado" },
];

export const PADRAO_LABEL = Object.fromEntries(PADROES.map((p) => [p.id, p.label]));

// Dados do evento que aparecem impressos no cabeçalho das cartelas.
export function linhasDoEvento(evento) {
  if (!evento) return [];
  const partes = String(evento.data || "").split("-");
  const data = partes.length === 3 ? `${partes[2]}/${partes[1]}/${partes[0]}` : evento.data || "";
  const primeira = [data, evento.horario, evento.local].filter(Boolean).join(" · ");
  const segunda = [evento.organizador, evento.descricao].filter(Boolean).join(" · ");
  return [primeira, segunda].filter(Boolean);
}

export const STATUS_PARTIDA = {
  aguardando: "Aguardando",
  em_andamento: "Em andamento",
  pausada: "Pausada",
  encerrada: "Encerrada",
};

export function matrizDaCartela(cartela) {
  const linhas = [];
  for (let r = 0; r < 5; r += 1) {
    linhas.push([
      cartela.b?.[r] ?? null,
      cartela.i?.[r] ?? null,
      cartela.n?.[r] ?? null,
      cartela.g?.[r] ?? null,
      cartela.o?.[r] ?? null,
    ]);
  }
  // O espaço central livre não entra em jogo, mesmo que a coluna N guarde 5 números.
  if (cartela.centro_livre) linhas[2][2] = null;
  return linhas;
}

export function numerosDaCartela(cartela) {
  const numeros = [];
  matrizDaCartela(cartela).forEach((linha, r) => {
    linha.forEach((valor, c) => {
      if (valor === null) return;
      if (r === 2 && c === 2 && cartela.centro_livre) return;
      numeros.push(valor);
    });
  });
  return numeros;
}

function combinacoes(padrao, celulasPersonalizadas) {
  const todas = [];
  for (let r = 0; r < 5; r += 1) todas.push([0, 1, 2, 3, 4].map((c) => [r, c]));
  for (let c = 0; c < 5; c += 1) todas.push([0, 1, 2, 3, 4].map((r) => [r, c]));

  const diagonalPrincipal = [0, 1, 2, 3, 4].map((i) => [i, i]);
  const diagonalSecundaria = [0, 1, 2, 3, 4].map((i) => [i, 4 - i]);

  switch (padrao) {
    case "linha":
      return todas.slice(0, 5);
    case "coluna":
      return todas.slice(5, 10);
    case "diagonal":
      return [diagonalPrincipal, diagonalSecundaria];
    case "quatro_cantos":
      return [[[0, 0], [0, 4], [4, 0], [4, 4]]];
    case "cartela_cheia":
      return [todas.flat()];
    case "personalizado":
      return [Array.isArray(celulasPersonalizadas) ? celulasPersonalizadas.map((chave) => String(chave).split("-").map(Number)) : []];
    default:
      return [todas.flat()];
  }
}

/**
 * Compara uma cartela com os números já sorteados.
 * Devolve marcação, faltantes por padrão e os padrões completos.
 */
export function conferirCartela(cartela, sorteados, padrao = "cartela_cheia", celulasPersonalizadas = []) {
  const marcados = new Set(sorteados);
  const matriz = matrizDaCartela(cartela);
  const marca = matriz.map((linha, r) =>
    linha.map((valor, c) => {
      if (valor === null) return true;
      if (r === 2 && c === 2 && cartela.centro_livre) return true;
      return marcados.has(valor);
    }),
  );

  const celulaFeita = (r, c) => marca[r]?.[c] === true;
  const padroes = combinacoes(padrao, celulasPersonalizadas);
  const resultados = padroes.map((celulas) => {
    const faltantes = celulas
      .filter(([r, c]) => !celulaFeita(r, c))
      .map(([r, c]) => matriz[r][c])
      .filter((v) => v !== null);
    return { completa: faltantes.length === 0, faltantes };
  });

  const numeros = numerosDaCartela(cartela);
  const faltantesGerais = numeros.filter((n) => !marcados.has(n));
  const vencedor = resultados.some((r) => r.completa);
  const faltantesPadrao = resultados.reduce(
    (menor, atual) => (atual.faltantes.length < menor.length ? atual.faltantes : menor),
    resultados[0]?.faltantes ?? [],
  );

  return {
    marca,
    matriz,
    total: numeros.length,
    marcados: numeros.length - faltantesGerais.length,
    faltantesGerais,
    vencedor,
    faltantesPadrao,
    padraoCompleto: vencedor ? padrao : null,
  };
}