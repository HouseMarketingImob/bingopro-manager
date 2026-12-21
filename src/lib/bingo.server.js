// Utilidades exclusivas do servidor: permissões, auditoria e geração de cartelas.
import { COLUNAS, matrizDaCartela } from "@/lib/bingo";

export const PERFIL = { ADMIN: "administrador", OPERADOR: "operador", CONSULTA: "consulta" };

export function perfilDe(user) {
  const cargo = user?.cargo;
  if (cargo === PERFIL.ADMIN || cargo === PERFIL.OPERADOR || cargo === PERFIL.CONSULTA) return cargo;
  return user?.role === "admin" ? PERFIL.ADMIN : PERFIL.OPERADOR;
}

function erroDePermissao(mensagem) {
  return Object.assign(new Error(mensagem), { status: 403 });
}

export function exigirEscrita(user) {
  if (perfilDe(user) === PERFIL.CONSULTA) throw erroDePermissao("Seu perfil é somente de consulta.");
  return perfilDe(user);
}

export function exigirAdmin(user) {
  if (perfilDe(user) !== PERFIL.ADMIN) throw erroDePermissao("Apenas administradores podem executar esta ação.");
}

export async function registrarAuditoria(base44, user, dados) {
  try {
    await base44.entities.Auditoria.create({
      usuario_nome: user?.full_name || user?.email || "Sistema",
      usuario_email: user?.email || "",
      acao: dados.acao,
      entidade: dados.entidade || "",
      entidade_id: dados.entidade_id || "",
      evento_id: dados.evento_id || "",
      partida_id: dados.partida_id || "",
      detalhes: dados.detalhes ? String(dados.detalhes).slice(0, 400) : "",
    });
  } catch {
    // A auditoria é complementar: nunca deve interromper a operação do bingo.
  }
}

/** Inteiro aleatório criptograficamente seguro em [0, max). */
export function inteiroAleatorio(max) {
  const limite = Math.floor(0x100000000 / max) * max;
  const buffer = new Uint32Array(1);
  let valor = 0;
  do {
    crypto.getRandomValues(buffer);
    valor = buffer[0];
  } while (valor >= limite);
  return valor % max;
}

export function embaralhar(lista) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i -= 1) {
    const j = inteiroAleatorio(i + 1);
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

/**
 * Gera as 5 colunas de uma cartela de 75 bolas, sem repetição e dentro da faixa.
 * Cada coluna sai em ordem crescente de cima para baixo (ex.: S 01, 04, 07, 11, 15).
 */
export function gerarNumerosCartela(centroLivre = false) {
  const cartela = {};
  for (const coluna of COLUNAS) {
    const faixa = Array.from({ length: 15 }, (_, i) => coluna.inicio + i);
    cartela[coluna.campo] = embaralhar(faixa)
      .slice(0, 5)
      .sort((a, b) => a - b);
  }
  const matriz = matrizDaCartela({ ...cartela, centro_livre: centroLivre });
  const assinatura = matriz
    .flat()
    .filter((n) => typeof n === "number")
    .sort((a, b) => a - b)
    .join("-");
  return { ...cartela, assinatura };
}