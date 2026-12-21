import { useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import ImagemUpload from "@/components/bingo/ImagemUpload";
import FormDialog from "@/components/forms/FormDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { atualizarEvento, criarEvento } from "@/lib/server-fns";

const VAZIO = { nome: "", data: "", horario: "", organizador: "", local: "", logo_url: "", descricao: "", status: "planejado" };

export default function EventoDialog({ open, onOpenChange, evento }) {
  const router = useRouter();
  const criar = useServerFn(criarEvento);
  const atualizar = useServerFn(atualizarEvento);
  const [form, setForm] = useState(VAZIO);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(
      evento
        ? {
            nome: evento.nome || "",
            data: evento.data || "",
            horario: evento.horario || "",
            organizador: evento.organizador || "",
            local: evento.local || "",
            logo_url: evento.logo_url || "",
            descricao: evento.descricao || "",
            status: evento.status || "planejado",
          }
        : VAZIO,
    );
  }, [open, evento]);

  const alterar = (campo) => (e) => setForm((atual) => ({ ...atual, [campo]: e.target.value }));

  const salvar = async () => {
    if (!form.nome.trim() || !form.data) {
      toast.error("Informe o nome e a data do evento.");
      return;
    }
    setSalvando(true);
    try {
      if (evento) await atualizar({ data: { id: evento.id, ...form } });
      else await criar({ data: form });
      toast.success(evento ? "Evento atualizado." : "Evento criado.");
      onOpenChange(false);
      router.invalidate();
    } catch (erro) {
      toast.error(erro?.message || "Não foi possível salvar o evento.");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={evento ? "Editar evento" : "Novo evento"}
      description="Dados do evento e do organizador responsável."
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={salvar} disabled={salvando}>
            {salvando ? "Salvando…" : "Salvar evento"}
          </Button>
        </>
      }
    >
      <div className="space-y-1.5">
        <Label htmlFor="evento-nome">Nome do evento</Label>
        <Input id="evento-nome" value={form.nome} onChange={alterar("nome")} placeholder="Bingo Beneficente" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="evento-data">Data</Label>
          <Input id="evento-data" type="date" value={form.data} onChange={alterar("data")} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="evento-horario">Horário</Label>
          <Input id="evento-horario" type="time" value={form.horario} onChange={alterar("horario")} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="evento-organizador">Organizador</Label>
          <Input id="evento-organizador" value={form.organizador} onChange={alterar("organizador")} placeholder="Igreja / Escola" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="evento-local">Local</Label>
          <Input id="evento-local" value={form.local} onChange={alterar("local")} placeholder="Salão principal" />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label>Logotipo do evento</Label>
        <ImagemUpload valor={form.logo_url || ""} onChange={(url) => setForm((atual) => ({ ...atual, logo_url: url }))} rotulo="Enviar logotipo" />
      </div>
      <div className="space-y-1.5">
        <Label>Status</Label>
        <Select value={form.status} onValueChange={(valor) => setForm((atual) => ({ ...atual, status: valor }))}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="planejado">Planejado</SelectItem>
            <SelectItem value="ativo">Ativo</SelectItem>
            <SelectItem value="encerrado">Encerrado</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="evento-descricao">Descrição</Label>
        <Textarea id="evento-descricao" value={form.descricao} onChange={alterar("descricao")} rows={3} />
      </div>
    </FormDialog>
  );
}