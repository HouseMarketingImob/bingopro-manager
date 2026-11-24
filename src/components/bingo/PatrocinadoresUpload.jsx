import { base44 } from "@/api/base44Client";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Image } from "@/components/ui/image";

// Envio das artes dos patrocinadores usadas no verso das folhas.
export default function PatrocinadoresUpload({ imagens = [], onChange, maximo = 9 }) {
  const inputRef = useRef(null);
  const [enviando, setEnviando] = useState(false);

  const enviar = async (evento) => {
    const arquivos = Array.from(evento.target.files || []);
    if (!arquivos.length) return;
    setEnviando(true);
    try {
      const urls = [];
      for (const arquivo of arquivos) {
        const { file_url } = await base44.integrations.Core.UploadPublicFile({ file: arquivo });
        urls.push(file_url);
      }
      onChange([...imagens, ...urls].slice(0, maximo));
      toast.success(`${urls.length} imagem(ns) adicionada(s).`);
    } catch (erro) {
      toast.error("Não foi possível enviar a imagem.");
    } finally {
      setEnviando(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const remover = (url) => onChange(imagens.filter((item) => item !== url));

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">
          {imagens.length} de {maximo} imagens
        </span>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="gap-2"
          disabled={enviando || imagens.length >= maximo}
          onClick={() => inputRef.current?.click()}
        >
          {enviando ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
          Adicionar imagens
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={enviar}
        />
      </div>

      {imagens.length > 0 && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {imagens.map((url, indice) => (
            <div key={`${url}-${indice}`} className="group relative overflow-hidden rounded-md border border-border bg-white">
              <Image
                src={url}
                alt={`Patrocinador ${indice + 1}`}
                fittingType="fit"
                className="h-20 w-full bg-white object-contain"
              />
              <button
                type="button"
                aria-label="Remover imagem"
                onClick={() => remover(url)}
                className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded bg-black/70 text-white opacity-0 transition-opacity group-hover:opacity-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}