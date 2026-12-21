import { useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import FormDialog from "@/components/forms/FormDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { PADROES } from "@/lib/bingo";
import { atualizarPartida, criarPartida } from "@/lib/server-fns";

export default function PartidaDialog({ open, onOpenChange, eventoId, partida }) {
  const router = useRouter();
  const criar = useServerFn(criarPartida);
  const atualizar = useServerFn(atualizarPartida);
  const [form, setForm] = useState({ nome: "", padrao_principal: "cartela_cheia", observacoes: "" });
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm({
      nome: partida?.nome || "",
      padrao_principal: partida?.padrao_principal || "cartela_cheia",
      observacoes: partida?.observacoes || "",
    });
  }, [open, partida]);

  const salvar = async () => {
    if (!form.nome.trim()) {
      toast.error("Informe o nome da partida.");
      return;
    }
    setSalvando(true);
    try {
      if (partida) await atualizar({ data: { id: partida.id, ...form } });
      else await criar({ data: { evento_id: eventoId, ...form } });
      toast.success(partida ? "Partida atualizada." : "Partida criada.");
      onOpenChange(false);
      router.invalidate();
    } catch (erro) {
      toast.error(erro?.message || "Não foi possível salvar a partida.");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={partida ? "Editar partida" : "Nova partida"}
      description="Cada partida tem seu próprio histórico de sorteios."
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={salvar} disabled={salvando}>
            {salvando ? "Salvando…" : "Salvar partida"}
          </Button>
        </>
      }
    >
      <div className="space-y-1.5">
        <Label htmlFor="partida-nome">Nome da partida</Label>
        <Input
          id="partida-nome"
          value={form.nome}
          onChange={(e) => setForm((atual) => ({ ...atual, nome: e.target.value }))}
          placeholder="1ª Rodada · Linha Cheia"
        />
      </div>
      <div className="space-y-1.5">
        <Label>Padrão de vitória</Label>
        <Select
          value={form.padrao_principal}
          onValueChange={(valor) => setForm((atual) => ({ ...atual, padrao_principal: valor }))}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PADROES.map((padrao) => (
              <SelectItem key={padrao.id} value={padrao.id}>
                {padrao.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="partida-obs">Observações</Label>
        <Textarea
          id="partida-obs"
          rows={3}
          value={form.observacoes}
          onChange={(e) => setForm((atual) => ({ ...atual, observacoes: e.target.value }))}
        />
      </div>
    </FormDialog>
  );
}