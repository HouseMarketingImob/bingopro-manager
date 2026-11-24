import { createFileRoute } from "@tanstack/react-router";
import { ShieldCheck } from "lucide-react";
import EmptyState from "@/components/arena/EmptyState";
import PageHeader from "@/components/arena/PageHeader";
import { listarAuditoria } from "@/lib/server-fns";

export const Route = createFileRoute("/_authed/_shell/auditoria")({
  head: () => ({ meta: [{ title: "Auditoria · Bingo Arena" }] }),
  loader: () => listarAuditoria(),
  component: AuditoriaPage,
});

function AuditoriaPage() {
  const registros = Route.useLoaderData();

  return (
    <div>
      <PageHeader title="Auditoria" subtitle="Registro das ações importantes dos operadores." />

      {registros.length === 0 ? (
        <EmptyState icon={ShieldCheck} title="Nenhuma ação registrada" description="As operações aparecem aqui conforme o uso do sistema." />
      ) : (
        <section className="arena-panel overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-border bg-secondary/40">
                  {["Data", "Operador", "Ação", "Detalhes"].map((titulo) => (
                    <th key={titulo} className="whitespace-nowrap px-3 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {titulo}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {registros.map((registro) => (
                  <tr key={registro.id} className="border-b border-border/60 last:border-0">
                    <td className="whitespace-nowrap px-3 py-2.5 text-muted-foreground">
                      {new Date(registro.created_date).toLocaleString("pt-BR", {
                        day: "2-digit",
                        month: "2-digit",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-foreground">{registro.usuario_nome || "—"}</td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <span className="rounded-full border border-border bg-secondary/60 px-2 py-0.5 text-xs text-foreground">
                        {registro.acao}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-muted-foreground">{registro.detalhes || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}