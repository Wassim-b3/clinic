import { ReactNode, useState } from "react";
import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { useAuth, type AppRole } from "@/lib/auth";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import {
  LayoutDashboard,
  Users,
  Calendar,
  Pill,
  FileText,
  User as UserIcon,
  LogOut,
  Globe,
  Menu,
  X
} from "lucide-react";

const sidebarMenu: Record<AppRole, { to: string; labelKey: string; icon: any }[]> = {
  admin: [
    { to: "/admin/dashboard", labelKey: "nav.dashboard", icon: LayoutDashboard },
    { to: "/admin/users", labelKey: "nav.users", icon: Users },
    { to: "/profile", labelKey: "nav.profile", icon: UserIcon },
  ],
  doctor: [
    { to: "/doctor/dashboard", labelKey: "nav.dashboard", icon: LayoutDashboard },
    { to: "/patients", labelKey: "nav.patients", icon: Users },
    { to: "/appointments", labelKey: "nav.appointments", icon: Calendar },
    { to: "/prescriptions", labelKey: "nav.prescriptions", icon: Pill },
    { to: "/medical-records", labelKey: "nav.records", icon: FileText },
    { to: "/profile", labelKey: "nav.profile", icon: UserIcon },
  ],
  nurse: [
    { to: "/nurse/dashboard", labelKey: "nav.dashboard", icon: LayoutDashboard },
    { to: "/patients2", labelKey: "nav.patients", icon: Users },
    { to: "/appointments2", labelKey: "nav.appointments", icon: Calendar },
    { to: "/profile", labelKey: "nav.profile", icon: UserIcon },
  ],
  patient: [
    { to: "/patient/dashboard", labelKey: "nav.dashboard", icon: LayoutDashboard },
    { to: "/appointments2", labelKey: "nav.myAppointments", icon: Calendar },
    { to: "/prescriptions", labelKey: "nav.myPrescriptions", icon: Pill },
    { to: "/medical-records", labelKey: "nav.myRecords", icon: FileText },
    { to: "/profile", labelKey: "nav.profile", icon: UserIcon },
  ],
};

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const { user, role, signOut } = useAuth();
  const navigate = useNavigate();
  const currentPath = useRouterState({ select: (s) => s.location.pathname });
  const { t, i18n } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);

  const handleLangChange = async (lang: string) => {
    i18n.changeLanguage(lang);
    localStorage.setItem("clinicflow_lang", lang);
    if (user) {
      try {
        await supabase.from("profiles").update({ language_preference: lang }).eq("id", user.id);
      } catch (err) {
        console.error("Language sync error:", err);
      }
    }
  };

  const menuItems = sidebarMenu[role ?? "patient"] || [];

  return (
    <div className="min-h-screen flex bg-slate-50/50 dark:bg-slate-900/40 text-slate-900 dark:text-slate-100">
      <aside className="hidden lg:flex w-64 flex-col bg-white dark:bg-slate-950 border-r border-slate-200 dark:border-slate-800 p-6 fixed inset-y-0 left-0 rtl:left-auto rtl:right-0 z-30">
        <Logo />
        <nav className="mt-10 flex-1 space-y-1">
          {menuItems.map((item) => {
            const isActive = currentPath === item.to || currentPath.startsWith(item.to + "/");
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? "bg-primary text-white shadow-lg shadow-primary/20"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-slate-100"
                }`}
              >
                <item.icon className="w-5 h-5" />
                <span>{t(item.labelKey)}</span>
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-2">
          <div className="px-2 text-xs">
            <p className="font-semibold truncate">{user?.email}</p>
            <p className="text-slate-400 capitalize">{role ?? "—"}</p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start gap-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20"
            onClick={() => signOut().then(() => navigate({ to: "/" }))}
          >
            <LogOut className="w-4 h-4" />
            <span>{t("nav.signout")}</span>
          </Button>
        </div>
      </aside>

      <div className="flex-1 lg:ml-64 rtl:lg:ml-0 rtl:lg:mr-64 flex flex-col min-h-screen">
        <header className="sticky top-0 z-20 flex items-center justify-between bg-white/80 dark:bg-slate-950/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-6 py-4">
          <div className="flex items-center gap-4 lg:hidden">
            <Button variant="ghost" size="icon" onClick={() => setIsOpen(true)}>
              <Menu className="w-6 h-6" />
            </Button>
            <Logo />
          </div>
          
          
         

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5 transition">
              <Globe className="w-4 h-4 text-slate-500" />
              <select
                value={i18n.language}
                onChange={(e) => handleLangChange(e.target.value)}
                className="bg-transparent text-xs font-semibold border-0 focus:ring-0 focus:outline-none cursor-pointer pr-1 text-slate-700 dark:text-slate-300"
              >
                <option value="en">English</option>
                <option value="fr">Français</option>
                <option value="ar">العربية</option>
              </select>
            </div>

            <div className="hidden sm:flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs text-slate-400 font-medium capitalize">{role}</span>
            </div>
          </div>
        </header>

        {isOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setIsOpen(false)} />
            <aside className="relative w-64 bg-white dark:bg-slate-950 p-6 flex flex-col h-full border-r border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between mb-8">
                <Logo />
                <Button variant="ghost" size="icon" onClick={() => setIsOpen(false)}>
                  <X className="w-5 h-5" />
                </Button>
              </div>
              <nav className="flex-1 space-y-1">
                {menuItems.map((item) => {
                  const isActive = currentPath === item.to || currentPath.startsWith(item.to + "/");
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setIsOpen(false)}
                      className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                        isActive
                          ? "bg-primary text-white shadow-lg"
                          : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-slate-100"
                      }`}
                    >
                      <item.icon className="w-5 h-5" />
                      <span>{t(item.labelKey)}</span>
                    </Link>
                  );
                })}
              </nav>
              <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-2">
                <div className="px-2 text-xs">
                  <p className="font-semibold truncate">{user?.email}</p>
                  <p className="text-slate-400 capitalize">{role ?? "—"}</p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full justify-start gap-2 text-red-600"
                  onClick={() => signOut().then(() => navigate({ to: "/" }))}
                >
                  <LogOut className="w-4 h-4" />
                  <span>{t("nav.signout")}</span>
                </Button>
              </div>
            </aside>
          </div>
        )}

        <main className="flex-1 p-6 sm:p-8 max-w-7xl mx-auto w-full transition-all duration-300">
          {children}
        </main>
      </div>
    </div>
  );
}