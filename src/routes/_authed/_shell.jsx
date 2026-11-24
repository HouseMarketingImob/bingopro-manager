import { Outlet, createFileRoute } from "@tanstack/react-router";
import AppShell from "@/components/AppShell";

export const Route = createFileRoute("/_authed/_shell")({
  component: ShellLayout,
});

function ShellLayout() {
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}