import { base44 } from "@/api/base44Client";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Image } from "@/components/ui/image";

// Upload de uma única imagem (logotipo do evento, arte da premiação) usada na impressão.
export default function ImagemUpload({ valor = "", onChange, rotulo = "Enviar imagem", className }) {
  const inputRef = useRef(null);
  const [enviando, setEnviando] = useState(false);

  const enviar = async (evento) => {
    const arquivo = evento.target.files?.[0];
    if (!arquivo) return;
    setEnviando(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadPublicFile({ file: arquivo });
      onChange(file_url);
    } catch {
      toast.error("Não foi possível enviar a imagem.");
    } finally {
      setEnviando(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div className={className}>
      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={enviar} />
      {valor ? (
        <div className="flex items-center gap-3 rounded-md border border-border bg-secondary/30 p-2">
          <Image src={valor} alt="Imagem selecionada" fittingType="fit" className="h-14 w-14 rounded bg-white object-contain" />
          <div className="flex flex-1 flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              className="gap-2"
              disabled={enviando}
              onClick={() => inputRef.current?.click()}
            >
              {enviando ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />} Trocar
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="gap-2 text-destructive"
              disabled={enviando}
              onClick={() => onChange("")}
            >
              <Trash2 className="h-4 w-4" /> Remover
            </Button>
          </div>
        </div>
      ) : (
        <Button
          type="button"
          variant="secondary"
          className="w-full gap-2"
          disabled={enviando}
          onClick={() => inputRef.current?.click()}
        >
          {enviando ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />} {rotulo}
        </Button>
      )}
    </div>
  );
}