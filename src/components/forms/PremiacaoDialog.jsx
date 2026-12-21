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
import { PADROES } from "@/lib/bingo";
import { cn } from "@/lib/utils";
import { atualizarPremiacao, criarPremiacao } from "@/lib/server-fns";

const VAZIO = { nome: "", descricao: "", valor: "", imagem_url: "", padrao: "cartela_cheia", celulas: [], ganhadores_qtd: 1, status: "ativa" };

export default function PremiacaoDialog({ open, onOpenChange, eventoId, premiacao }) {
  const router = useRouter();
  const criar = useServerFn(criarPremiacao);
  const atualizar = useServerFn(atualizarPremiacao);
  const [form, setForm] = useState(VAZIO);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(premiacao ? { ...VAZIO, ...premiacao, celulas: premiacao.celulas || [] } : VAZIO);
  }, [open, premiacao]);

  const alternarCelula = (chave) => {
    setForm((atual) => ({
      ...atual,
      celulas: atual.celulas.includes(chave) ? atual.celulas.filter((c) => c !== chave) : [...atual.celulas, chave],
    }));
  };

  const salvar = async () => {
    if (!form.nome.trim()) {
      toast.error("Informe o nome da premiação.");
      return;
    }
    setSalvando(true);
    try {
      const dados = {
        nome: form.nome,
        descricao: form.descricao,
        valor: form.valor,
        imagem_url: form.imagem_url || "",
        padrao: form.padrao,
        celulas: form.celulas,
        ganhadores_qtd: Number(form.ganhadores_qtd) || 1,
        status: form.status,
      };
      if (premiacao) await atualizar({ data: { id: premiacao.id, ...dados } });
      else await criar({ data: { evento_id: eventoId, ...dados } });
      toast.success(premiacao ? "Premiação atualizada." : "Premiação cadastrada.");
      onOpenChange(false);
      router.invalidate();
    } catch (erro) {
      toast.error(erro?.message || "Não foi possível salvar a premiação.");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={premiacao ? "Editar premiação" : "Nova premiação"}
      description="Padrão necessário para vencer e quantidade de ganhadores."
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={salvar} disabled={salvando}>
            {salvando ? "Salvando…" : "Salvar premiação"}
          </Button>
        </>
      }
    >
      <div className="space-y-1.5">
        <Label htmlFor="prem-nome">Nome da premiação</Label>
        <Input id="prem-nome" value={form.nome} onChange={(e) => setForm((a) => ({ ...a, nome: e.target.value }))} placeholder="Prêmio principal" />
      </div>
      <div className="space-y-1.5">
        <Label>Imagem da premiação</Label>
        <ImagemUpload
          valor={form.imagem_url || ""}
          onChange={(url) => setForm((a) => ({ ...a, imagem_url: url }))}
          rotulo="Enviar imagem do prêmio"
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="prem-valor">Valor ou prêmio</Label>
          <Input id="prem-valor" value={form.valor || ""} onChange={(e) => setForm((a) => ({ ...a, valor: e.target.value }))} placeholder="R$ 1.500,00" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="prem-ganhadores">Ganhadores</Label>
          <Input
            id="prem-ganhadores"
            type="number"
            min={1}
            value={form.ganhadores_qtd}
            onChange={(e) => setForm((a) => ({ ...a, ganhadores_qtd: e.target.value }))}
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label>Padrão necessário</Label>
          <Select value={form.padrao} onValueChange={(valor) => setForm((a) => ({ ...a, padrao: valor }))}>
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
          <Label>Status</Label>
          <Select value={form.status} onValueChange={(valor) => setForm((a) => ({ ...a, status: valor }))}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ativa">Ativa</SelectItem>
              <SelectItem value="inativa">Inativa</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {form.padrao === "personalizado" && (
        <div className="space-y-1.5">
          <Label>Marque as casas do padrão</Label>
          <div className="grid w-fit grid-cols-5 gap-1">
            {Array.from({ length: 25 }, (_, i) => {
              const chave = `${Math.floor(i / 5)}-${i % 5}`;
              const ativo = form.celulas.includes(chave);
              return (
                <button
                  key={chave}
                  type="button"
                  onClick={() => alternarCelula(chave)}
                  aria-label={`Casa ${chave}`}
                  className={cn(
                    "h-9 w-9 rounded-sm border text-xs",
                    ativo ? "border-primary bg-primary/25 text-primary" : "border-border bg-secondary/40 text-muted-foreground",
                  )}
                >
                  {ativo ? "✓" : ""}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="prem-desc">Descrição</Label>
        <Textarea id="prem-desc" rows={2} value={form.descricao || ""} onChange={(e) => setForm((a) => ({ ...a, descricao: e.target.value }))} />
      </div>
    </FormDialog>
  );
}