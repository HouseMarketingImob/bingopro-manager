import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Lock, UserPlus, Users } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import EmptyState from "@/components/arena/EmptyState";
import PageHeader from "@/components/arena/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { convidarUsuario, definirCargo, listarEquipe } from "@/lib/server-fns";

export const Route = createFileRoute("/_authed/_shell/equipe")({
  head: () => ({ meta: [{ title: "Equipe · Bingo Arena" }] }),
  loader: () => listarEquipe(),
  component: EquipePage,
});

const CARGOS = [
  { id: "administrador", label: "Administrador" },
  { id: "operador", label: "Operador" },
  { id: "consulta", label: "Consulta" },
];

function EquipePage() {
  const { permitido, usuarios } = Route.useLoaderData();
  const router = useRouter();
  const alterar = useServerFn(definirCargo);
  const convidar = useServerFn(convidarUsuario);
  const [email, setEmail] = useState("");
  const [enviando, setEnviando] = useState(false);

  const enviarConvite = async () => {
    if (!email.trim()) return toast.error("Informe o e-mail do operador.");
    setEnviando(true);
    try {
      await convidar({ data: { email: email.trim() } });
      toast.success("Convite enviado.");
      setEmail("");
      router.invalidate();
    } catch (erro) {
      toast.error(erro?.message || "Não foi possível enviar o convite.");
    } finally {
      setEnviando(false);
    }
  };

  const mudarCargo = async (id, cargo) => {
    try {
      await alterar({ data: { id, cargo } });
      toast.success("Cargo atualizado.");
      router.invalidate();
    } catch (erro) {
      toast.error(erro?.message || "Não foi possível alterar o cargo.");
    }
  };

  if (!permitido) {
    return (
      <div>
        <PageHeader title="Equipe" subtitle="Níveis de acesso dos operadores." />
        <EmptyState icon={Lock} title="Acesso restrito" description="Apenas administradores podem gerenciar os níveis de acesso da equipe." />
      </div>
    );
  }

  return (
    <div>
      <PageHeader title="Equipe" subtitle="Defina quem administra, opera o sorteio ou apenas consulta." />

      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <Input
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="email@dooperador.com"
          type="email"
          className="h-11"
          onKeyDown={(e) => e.key === "Enter" && enviarConvite()}
        />
        <Button className="h-11 gap-2" onClick={enviarConvite} disabled={enviando}>
          <UserPlus className="h-4 w-4" /> {enviando ? "Enviando…" : "Convidar operador"}
        </Button>
      </div>

      <section className="arena-panel overflow-hidden">
        <div className="flex items-center gap-2 border-b border-border px-4 py-3">
          <Users className="h-4 w-4 text-primary" />
          <p className="font-display text-sm font-semibold text-foreground">{usuarios.length} integrantes</p>
        </div>
        <div className="divide-y divide-border">
          {usuarios.map((usuario) => (
            <div key={usuario.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-foreground">{usuario.full_name || "Sem nome"}</p>
                <p className="truncate text-xs text-muted-foreground">{usuario.email}</p>
              </div>
              <Select value={usuario.cargo} onValueChange={(valor) => mudarCargo(usuario.id, valor)}>
                <SelectTrigger className="h-10 w-44">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CARGOS.map((cargo) => (
                    <SelectItem key={cargo.id} value={cargo.id}>
                      {cargo.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ))}
        </div>
      </section>

      <p className="mt-3 text-xs text-muted-foreground">
        Administradores têm acesso completo, inclusive exclusões e gestão da equipe. Operadores gerenciam partidas, cartelas e
        sorteios. Consulta apenas visualiza.
      </p>
    </div>
  );
}