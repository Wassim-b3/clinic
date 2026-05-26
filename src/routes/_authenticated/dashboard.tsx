import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/_authenticated/dashboard")({
  component: DashboardRedirect,
});

function DashboardRedirect() {
  const { role, loading } = useAuth();
  const nav = useNavigate();

  useEffect(() => {
    if (!loading) {
      if (role === "doctor") {
        nav({ to: "/doctor/dashboard" as any });
      } else if (role === "nurse") {
        nav({ to: "/nurse/dashboard" as any });
      } else {
        nav({ to: "/patient/dashboard" as any });
      }
    }
  }, [role, loading, nav]);

  return (
    <div className="min-h-[50vh] flex items-center justify-center">
      <div className="animate-pulse text-muted-foreground font-medium text-sm">
        Redirecting to your dashboard...
      </div>
    </div>
  );
}
