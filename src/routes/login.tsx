import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, useEffect, useRef, useCallback } from "react";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/Logo";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useTranslation } from "react-i18next";

export const Route = createFileRoute("/login")({ component: LoginPage });

function LoginPage() {
  const nav = useNavigate();
  const { user } = useAuth();
  const { t } = useTranslation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const isRedirecting = useRef(false);

  // Forgot password states
  const [resetEmail, setResetEmail] = useState("");
  const [resetOpen, setResetOpen] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);

  const redirectBasedOnRole = useCallback(async (userId: string) => {
    if (isRedirecting.current) return;
    isRedirecting.current = true;
    setLoading(true);

    try {
      const { data: rolesData, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", userId);

      if (error) throw error;

      let primaryRole = "patient";
      if (rolesData && rolesData.length > 0) {
        const roles = rolesData.map((r) => r.role as string);
        if (roles.includes("admin")) primaryRole = "admin";
        else if (roles.includes("doctor")) primaryRole = "doctor";
        else if (roles.includes("nurse")) primaryRole = "nurse";
      }

      if (primaryRole === "admin") {
        nav({ to: "/admin/dashboard" as any });
      } else if (primaryRole === "doctor") {
        nav({ to: "/doctor/dashboard" as any });
      } else if (primaryRole === "nurse") {
        nav({ to: "/nurse/dashboard" as any });
      } else {
        nav({ to: "/patient/dashboard" as any });
      }
    } catch (err) {
      console.error("Error fetching role:", err);
      nav({ to: "/patient/dashboard" as any });
    } finally {
      setLoading(false);
    }
  }, [nav]);

  useEffect(() => { 
    if (user) {
      redirectBasedOnRole(user.id);
    }
  }, [user, redirectBasedOnRole]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { data: authData, error } = await supabase.auth.signInWithPassword({ email, password });
    
    if (error) {
      setLoading(false);
      return toast.error(error.message);
    }
    
    toast.success("Welcome back!");
    if (authData?.user) {
      await redirectBasedOnRole(authData.user.id);
    }
  };

  const handleSendReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(resetEmail, {
        redirectTo: window.location.origin,
      });
      if (error) throw error;
      toast.success(t("auth.sendResetLink") + " - Success!");
      setResetOpen(false);
      setResetEmail("");
    } catch (err: any) {
      toast.error(err.message || "Failed to send reset link");
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="hidden lg:flex relative items-center justify-center p-12 gradient-primary text-white overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,white,transparent_40%)] opacity-10" />
        <div className="relative max-w-md animate-fade-in">
          <Logo className="text-white [&_span]:text-white [&_span]:bg-none" />
          <h1 className="text-4xl font-extrabold mt-12 leading-tight">{t("auth.welcomeBack")}.</h1>
          <p className="mt-4 text-white/80">Manage appointments, patients and prescriptions — all from one place.</p>
        </div>
      </div>
      <div className="flex items-center justify-center p-6 sm:p-12 bg-background">
        <div className="w-full max-w-md space-y-6">
          <div className="lg:hidden mb-8 flex justify-center"><Logo /></div>
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight">{t("auth.signin")}</h2>
            <p className="text-muted-foreground mt-2">Enter your credentials to access your dashboard.</p>
          </div>
          <form onSubmit={submit} className="mt-8 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">{t("auth.email")}</Label>
              <Input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">{t("auth.password")}</Label>
                
                {/* Forgot Password Dialog */}
                <Dialog open={resetOpen} onOpenChange={setResetOpen}>
                  <DialogTrigger asChild>
                    <button
                      type="button"
                      className="text-xs font-semibold text-primary hover:underline bg-transparent border-0 cursor-pointer"
                    >
                      {t("auth.forgotPassword")}
                    </button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                      <DialogTitle>{t("auth.resetPassword")}</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleSendReset} className="space-y-4 pt-4">
                      <div className="space-y-2">
                        <Label htmlFor="reset-email">{t("auth.email")}</Label>
                        <Input
                          id="reset-email"
                          type="email"
                          required
                          value={resetEmail}
                          onChange={(e) => setResetEmail(e.target.value)}
                          placeholder="you@example.com"
                        />
                      </div>
                      <DialogFooter className="pt-4">
                        <Button type="submit" disabled={resetLoading} className="w-full">
                          {resetLoading ? "Sending..." : t("auth.sendResetLink")}
                        </Button>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>
              <Input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <Button type="submit" disabled={loading} className="w-full h-11 shadow-elegant mt-2">
              {loading ? "Signing in…" : t("auth.signin")}
            </Button>
          </form>
          
          <div className="space-y-2 pt-2 text-center text-sm">
            <p className="text-muted-foreground">
              {t("auth.newPatient")}{" "}
              <Link to="/register" className="font-semibold text-primary hover:underline">
                {t("nav.signup")}
              </Link>
            </p>
            <p className="text-xs">
              <Link to="/" className="text-muted-foreground hover:text-primary transition flex items-center justify-center gap-1">
                ← {t("auth.backToHome")}
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
