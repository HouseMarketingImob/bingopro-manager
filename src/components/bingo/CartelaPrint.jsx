import { COLUNAS, linhasDoEvento, matrizDaCartela } from "@/lib/bingo";
import { cn } from "@/lib/utils";

// Layout independente da interface: fundo branco, cores sólidas, legível em impressão.
export default function CartelaPrint({ cartela, modelo = {}, className }) {
  const cor = modelo.cor_primaria || "#111111";
  const linhas = matrizDaCartela(cartela);
  const comBorda = modelo.mostrar_bordas !== false;
  const info = linhasDoEvento(modelo.evento);

  return (
    <div
      className={cn("flex flex-col bg-white text-black", className)}
      style={{
        border: comBorda ? `1.4px solid ${cor}` : "none",
        borderRadius: "2mm",
        padding: "3mm",
        breakInside: "avoid",
        minHeight: 0,
        overflow: "hidden",
      }}
    >
      <div className="flex items-center justify-between gap-2" style={{ borderBottom: `1px solid ${cor}33`, paddingBottom: "1.5mm" }}>
        <div className="flex min-w-0 items-center gap-2">
          {modelo.logo_url ? <img src={modelo.logo_url} alt="" style={{ height: "7mm", objectFit: "contain" }} /> : null}
          <span
            className="truncate"
            style={{ fontFamily: "'Chakra Petch', sans-serif", fontWeight: 700, fontSize: "8.5pt", color: cor }}
          >
            {modelo.cabecalho || "SORTE ARENA"}
          </span>
        </div>
        <span style={{ fontFamily: "'Chakra Petch', sans-serif", fontWeight: 700, fontSize: "10pt" }}>
          {cartela.identificador}
        </span>
      </div>

      {info.length > 0 && (
        <div style={{ marginTop: "1mm", fontSize: "5.4pt", lineHeight: 1.3, color: "#555555" }}>
          {info.map((linha, indice) => (
            <p key={indice} style={{ margin: 0, color: indice === 0 ? "#555555" : "#777777" }}>
              {linha}
            </p>
          ))}
        </div>
      )}

      <div
        className="grid grid-cols-5"
        style={{
          marginTop: "2mm",
          gap: "0.7mm",
          flex: 1,
          minHeight: 0,
          gridTemplateRows: "auto repeat(5, minmax(0, 1fr))",
        }}
      >
        {COLUNAS.map((coluna) => (
          <div
            key={coluna.letra}
            style={{
              backgroundColor: cor,
              color: "#ffffff",
              textAlign: "center",
              fontFamily: "'Chakra Petch', sans-serif",
              fontWeight: 700,
              fontSize: "9pt",
              padding: "0.8mm 0",
              borderRadius: "1mm",
            }}
          >
            {coluna.letra}
          </div>
        ))}
        {linhas.map((linha, r) =>
          linha.map((valor, c) => {
            const livre = valor === null;
            return (
              <div
                key={`${r}-${c}`}
                style={{
                  border: `0.8px solid ${cor}55`,
                  borderRadius: "1mm",
                  display: "grid",
                  placeItems: "center",
                  minHeight: 0,
                  overflow: "hidden",
                  fontFamily: "'Chakra Petch', sans-serif",
                  fontWeight: 700,
                  fontSize: livre ? "5pt" : "12pt",
                  letterSpacing: livre ? "0.4px" : 0,
                  color: livre ? "#666666" : "#000000",
                }}
              >
                {livre ? "LIVRE" : valor}
              </div>
            );
          }),
        )}
      </div>

      <div
        className="flex items-center justify-between gap-2"
        style={{ marginTop: "2mm", fontSize: "6pt", color: "#555555" }}
      >
        <span className="truncate">{modelo.rodape || "Boa sorte!"}</span>
        <span>Cartela {cartela.identificador}</span>
      </div>

      <div
        style={{
          marginTop: "1.5mm",
          paddingTop: "1mm",
          borderTop: `1px dashed ${cor}99`,
          flexShrink: 0,
        }}
      >
        <div className="flex items-center justify-between gap-2" style={{ fontSize: "5.5pt", color: "#333333" }}>
          <span style={{ fontFamily: "'Chakra Petch', sans-serif", fontWeight: 700, letterSpacing: "0.3px" }}>
            CANHOTO · {cartela.identificador}
          </span>
          <span style={{ color: "#888888" }}>Cadastro do sorteio</span>
        </div>
        <div className="flex items-end gap-2" style={{ marginTop: "1.2mm", fontSize: "5.5pt", color: "#777777" }}>
          <span style={{ flex: 1, borderBottom: `0.6px solid ${cor}66`, paddingBottom: "0.5mm" }}>Nome</span>
          <span style={{ width: "20mm", borderBottom: `0.6px solid ${cor}66`, paddingBottom: "0.5mm" }}>Telefone</span>
        </div>
      </div>
    </div>
  );
}