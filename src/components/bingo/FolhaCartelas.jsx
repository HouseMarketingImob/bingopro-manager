import { COLUNAS, linhasDoEvento, matrizDaCartela } from "@/lib/bingo";

const FONTE = "'Chakra Petch', sans-serif";

// Código de barras decorativo do número da folha.
function CodigoBarras({ codigo, cor }) {
  const barras = String(codigo || "0")
    .split("")
    .flatMap((char, indice) => {
      const base = char.charCodeAt(0) + indice;
      return [1 + (base % 3), 1 + ((base >> 2) % 2), 1 + ((base >> 4) % 3)];
    });

  return (
    <div className="flex items-end" style={{ height: "6mm", gap: "0.3mm" }} aria-hidden="true">
      {barras.map((peso, indice) => (
        <span
          key={indice}
          style={{
            width: `${peso * 0.26}mm`,
            height: "100%",
            backgroundColor: indice % 2 === 0 ? cor : "transparent",
          }}
        />
      ))}
    </div>
  );
}

function CartelaTicket({ cartela, premio, posicao, cor, comBorda }) {
  const linhas = matrizDaCartela(cartela);

  return (
    <div
      className="flex min-h-0 w-full flex-col"
      style={{
        border: comBorda ? `1px solid ${cor}` : "none",
        borderRadius: "1.6mm",
        padding: "1.5mm",
        backgroundColor: "#ffffff",
        overflow: "hidden",
      }}
    >
      <div className="flex items-center justify-between" style={{ fontSize: "5.2pt" }}>
        <span style={{ fontFamily: FONTE, fontWeight: 700, color: cor, letterSpacing: "0.4px" }}>
          {posicao}º JOGO
        </span>
        <span style={{ fontFamily: FONTE, fontWeight: 700, color: "#555555" }}>{cartela.identificador}</span>
      </div>

      <div className="grid grid-cols-5" style={{ gap: "0.5mm", marginTop: "0.8mm" }}>
        {COLUNAS.map((coluna) => (
          <div
            key={coluna.letra}
            style={{
              backgroundColor: cor,
              color: "#ffffff",
              textAlign: "center",
              fontFamily: FONTE,
              fontWeight: 700,
              fontSize: "7.5pt",
              padding: "0.4mm 0",
              borderRadius: "0.8mm",
            }}
          >
            {coluna.letra}
          </div>
        ))}
      </div>

      <div
        className="grid flex-1 grid-cols-5"
        style={{ gap: "0.5mm", marginTop: "0.5mm", gridTemplateRows: "repeat(5, minmax(0, 1fr))" }}
      >
        {linhas.map((linha, r) =>
          linha.map((valor, c) => (
            <div
              key={`${r}-${c}`}
              style={{
                border: `0.6px solid ${cor}44`,
                borderRadius: "0.8mm",
                display: "grid",
                placeItems: "center",
                fontFamily: FONTE,
                fontWeight: 700,
                fontSize: "11pt",
                color: "#111111",
                overflow: "hidden",
              }}
            >
              {valor === null ? "" : valor}
            </div>
          )),
        )}
      </div>

      <div className="flex items-center justify-center gap-1.5" style={{ marginTop: "0.8mm", minHeight: "8mm" }}>
        {premio?.imagem_url ? (
          <img src={premio.imagem_url} alt="" style={{ height: "7mm", maxWidth: "22mm", objectFit: "contain" }} />
        ) : null}
        <div style={{ textAlign: "center", lineHeight: 1.15, minWidth: 0 }}>
          <p
            style={{
              margin: 0,
              fontFamily: FONTE,
              fontWeight: 700,
              fontSize: "6.8pt",
              color: cor,
              textTransform: "uppercase",
            }}
          >
            {posicao}º {premio?.nome || "Boa sorte"}
          </p>
          {premio?.valor ? (
            <p style={{ margin: 0, fontSize: "5.6pt", color: "#555555" }}>{premio.valor}</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}

// Folha A4 no modelo do talão: cabeçalho do evento, 5 cartelas (2-1-2) com prêmios e canhoto.
export default function FolhaCartelas({ cartelas = [], evento, premios = [], modelo = {}, sequencia = 1 }) {
  const cor = modelo.cor_primaria || "#111111";
  const comBorda = modelo.mostrar_bordas !== false;
  const info = linhasDoEvento(evento);
  const titulo = modelo.cabecalho || evento?.nome || "SORTE ARENA";
  const numero = cartelas[0]?.identificador || "—";
  const ultimo = cartelas[cartelas.length - 1]?.identificador || numero;

  const linhas = [cartelas.slice(0, 2), cartelas.slice(2, 3), cartelas.slice(3, 5)];
  const posicoes = [
    [1, 2],
    [3],
    [4, 5],
  ];

  return (
    <div
      className="print-sheet mx-auto bg-white text-black shadow-lg"
      style={{
        width: "210mm",
        height: "297mm",
        padding: "6mm",
        display: "flex",
        flexDirection: "column",
        fontFamily: FONTE,
      }}
    >
      <header
        className="flex items-center justify-between gap-3"
        style={{ borderBottom: `1.6px solid ${cor}`, paddingBottom: "2mm" }}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          {modelo.logo_url ? (
            <img src={modelo.logo_url} alt="" style={{ height: "11mm", maxWidth: "26mm", objectFit: "contain" }} />
          ) : null}
          <div style={{ minWidth: 0 }}>
            <p
              style={{
                margin: 0,
                fontFamily: FONTE,
                fontWeight: 700,
                fontSize: "12pt",
                textTransform: "uppercase",
                color: cor,
                lineHeight: 1.05,
              }}
            >
              {titulo}
            </p>
            {info.map((linha, indice) => (
              <p
                key={indice}
                style={{
                  margin: 0,
                  fontSize: indice === 0 ? "7pt" : "6pt",
                  color: indice === 0 ? "#333333" : "#666666",
                }}
              >
                {linha}
              </p>
            ))}
          </div>
        </div>
        <div
          style={{
            width: "11mm",
            height: "11mm",
            borderRadius: "999px",
            border: `1.4px solid ${cor}`,
            display: "grid",
            placeItems: "center",
            fontFamily: FONTE,
            fontWeight: 700,
            fontSize: "10pt",
            color: cor,
            flexShrink: 0,
          }}
        >
          {sequencia}
        </div>
      </header>

      <div className="flex flex-1 flex-col" style={{ gap: "2.5mm", padding: "2.5mm 0", minHeight: 0 }}>
        {linhas.map((grupo, indice) => (
          <div
            key={indice}
            className="flex min-h-0 flex-1"
            style={{ gap: "3mm", justifyContent: grupo.length === 1 ? "center" : "space-between" }}
          >
            {grupo.map((cartela, coluna) => (
              <div key={cartela.id} className="flex min-h-0" style={{ width: "calc(50% - 1.5mm)" }}>
                <CartelaTicket
                  cartela={cartela}
                  premio={premios[posicoes[indice][coluna] - 1]}
                  posicao={posicoes[indice][coluna]}
                  cor={cor}
                  comBorda={comBorda}
                />
              </div>
            ))}
          </div>
        ))}
      </div>

      <div
        className="flex items-end justify-between"
        style={{ borderTop: `1px solid ${cor}33`, paddingTop: "1.5mm" }}
      >
        <div>
          <p style={{ margin: 0, fontSize: "5.2pt", color: "#777777", textTransform: "uppercase", letterSpacing: "0.6px" }}>
            Número
          </p>
          <p style={{ margin: 0, fontFamily: FONTE, fontWeight: 700, fontSize: "12pt", color: cor }}>{numero}</p>
        </div>
        <CodigoBarras codigo={numero} cor={cor} />
      </div>

      <div
        className="flex items-end justify-between gap-4"
        style={{ marginTop: "2mm", borderTop: `1px dashed ${cor}88`, paddingTop: "1.5mm" }}
      >
        <div className="min-w-0 flex-1">
          <p
            style={{
              margin: 0,
              fontFamily: FONTE,
              fontWeight: 700,
              fontSize: "5.8pt",
              textTransform: "uppercase",
              letterSpacing: "0.5px",
              color: cor,
            }}
          >
            {titulo}
          </p>
          <p style={{ margin: "1.2mm 0 0", fontSize: "6.4pt", color: "#333333" }}>
            NOME:{" "}
            <span style={{ display: "inline-block", width: "58mm", borderBottom: `0.6px solid ${cor}66` }} />
          </p>
          <p style={{ margin: "1.2mm 0 0", fontSize: "6.4pt", color: "#333333" }}>
            ENDEREÇO:{" "}
            <span style={{ display: "inline-block", width: "68mm", borderBottom: `0.6px solid ${cor}66` }} />
          </p>
        </div>
        <div style={{ textAlign: "right", flexShrink: 0 }}>
          <p style={{ margin: 0, fontSize: "5.2pt", color: "#777777" }}>
            Cartelas {numero} a {ultimo}
          </p>
          <p style={{ margin: 0, fontFamily: FONTE, fontWeight: 700, fontSize: "8pt", color: cor }}>{numero}</p>
        </div>
      </div>
    </div>
  );
}