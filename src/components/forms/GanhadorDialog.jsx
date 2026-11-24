import { useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import FormDialog from "@/components/forms/FormDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { registrarGanhador } from "@/lib/sorteio-fns";

export default function GanhadorDialog({ open, onOpenChange, partidaId, identificador, premiacoes = [], padrao }) {
  const router = useRouter();
  const registrar = useServerFn(registrarGanhador);
  const [nome, setNome] = useState("");
  const [documento, setDocumento] = useState("");
  const [premiacaoId, setPremiacaoId] = useState("");
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!open) return;
    setNome("");
    setDocumento("");
    const correspondente = premiacoes.find((p) => p.padrao === padrao);
    setPremiacaoId(correspondente?.id || premiacoes[0]?.id || "");
  }, [open, premiacoes, padrao]);

  const salvar = async () => {
    if (!nome.trim()) {
      toast.error("Informe o nome do ganhador.");
      return;
    }
    setSalvando(true);
    try {
      await registrar({
        data: {
          partida_id: partidaId,
          cartela_identificador: identificador,
          nome_ganhador: nome,
          documento,
          premiacao_id: premiacaoId || undefined,
          padrao,
        },
      });
      toast.success("Ganhador registrado.");
      onOpenChange(false);
      router.invalidate();
    } catch (erro) {
      toast.error(erro?.message || "Não foi possível registrar o ganhador.");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Registrar ganhador"
      description={`Cartela ${identificador} · confirmação do operador`}
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={salvar} disabled={salvando}>
            {salvando ? "Registrando…" : "Confirmar ganhador"}
          </Button>
        </>
      }
    >
      <div className="space-y-1.5">
        <Label htmlFor="ganhador-nome">Nome do ganhador</Label>
        <Input id="ganhador-nome" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Nome completo" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="ganhador-doc">Documento (opcional)</Label>
        <Input id="ganhador-doc" value={documento} onChange={(e) => setDocumento(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label>Premiação</Label>
        <Select value={premiacaoId} onValueChange={setPremiacaoId}>
          <SelectTrigger>
            <SelectValue placeholder="Selecione" />
          </SelectTrigger>
          <SelectContent>
            {premiacoes.map((premiacao) => (
              <SelectItem key={premiacao.id} value={premiacao.id}>
                {premiacao.nome}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </FormDialog>
  );
}