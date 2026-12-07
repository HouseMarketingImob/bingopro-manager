// Verso da folha: áreas reservadas para anúncios de patrocinadores.
export default function PatrocinadoresPrint({ patrocinadores = [], imagens = [], anuncios = 4, modelo = {} }) {
  const cor = modelo.cor_primaria || "#111111";
  const total = Math.max(2, anuncios);
  const colunas = total >= 9 ? 3 : 2;
  const linhas = Math.ceil(total / colunas);
  const vagas = Array.from({ length: linhas * colunas }, (_, i) => ({
    nome: patrocinadores[i] || "",
    imagem: imagens[i] || "",
  }));

  return (
    <div style={{ height: "281mm", display: "flex", flexDirection: "column", color: "#000000" }}>
      <div
        className="flex items-center justify-between gap-2"
        style={{ borderBottom: `1px solid ${cor}33`, paddingBottom: "2mm", marginBottom: "3mm" }}
      >
        <span style={{ fontFamily: "'Chakra Petch', sans-serif", fontWeight: 700, fontSize: "8.5pt", color: cor }}>
          {modelo.cabecalho || "SORTE ARENA"}
        </span>
        <span style={{ fontSize: "7pt", letterSpacing: "1.5px", textTransform: "uppercase", color: "#777777" }}>
          Patrocinadores
        </span>
      </div>

      <div
        style={{
          flex: 1,
          display: "grid",
          gridTemplateColumns: `repeat(${colunas}, 1fr)`,
          gridTemplateRows: `repeat(${linhas}, 1fr)`,
          gap: "4mm",
        }}
      >
        {vagas.map((vaga, indice) => (
          <div
            key={indice}
            style={{
              border: `1.2px dashed ${cor}66`,
              borderRadius: "2mm",
              padding: vaga.imagem ? "1.5mm" : "3mm",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
            }}
          >
            {vaga.imagem ? (
              <img
                src={vaga.imagem}
                alt={vaga.nome || "Patrocinador"}
                style={{ width: "100%", height: "100%", objectFit: "contain" }}
              />
            ) : (
              <>
                {vaga.nome ? (
                  <span
                    className="truncate"
                    style={{ fontFamily: "'Chakra Petch', sans-serif", fontWeight: 700, fontSize: "9pt", color: cor }}
                  >
                    {vaga.nome}
                  </span>
                ) : null}
                <span
                  style={{
                    flex: 1,
                    display: "grid",
                    placeItems: "center",
                    fontSize: "7pt",
                    letterSpacing: "1px",
                    textTransform: "uppercase",
                    color: "#a0a7b2",
                    textAlign: "center",
                  }}
                >
                  Espaço para anúncio
                </span>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}