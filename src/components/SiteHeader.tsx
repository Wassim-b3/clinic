import { Link } from "@tanstack/react-router";
import { Logo } from "./Logo";
import { Button } from "./ui/button";
import { useAuth } from "@/lib/auth";
import { useTranslation } from "react-i18next";
import { supabase } from "@/integrations/supabase/client";
import { Globe } from "lucide-react";

export function SiteHeader() {
  const { user } = useAuth();
  const { t, i18n } = useTranslation();

  const handleLangChange = async (lang: string) => {
    i18n.changeLanguage(lang);
    localStorage.setItem("clinicflow_lang", lang);
    if (user) {
      try {
        await supabase.from("profiles").update({ language_preference: lang }).eq("id", user.id);
      } catch (err) {
        console.error("Failed to sync language preference to profile:", err);
      }
    }
  };

  return (
    <header className="fixed top-0 inset-x-0 z-50 glass-card border-b bg-background/80 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        <Logo />
        
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium">
          <a href="#home" className="hover:text-primary transition">{t("nav.home")}</a>
          <a href="#about" className="hover:text-primary transition">{t("nav.about")}</a>
          <a href="#services" className="hover:text-primary transition">{t("nav.services")}</a>
          <a href="#contact" className="hover:text-primary transition">{t("nav.contact")}</a>
        </nav>
        
        <div className="flex items-center gap-3">
          {/* Language Selector */}
          <div className="flex items-center gap-1.5 bg-secondary/80 hover:bg-secondary border rounded-lg px-2 py-1.5 transition">
            <Globe className="w-4 h-4 text-muted-foreground" />
            <select
              value={i18n.language}
              onChange={(e) => handleLangChange(e.target.value)}
              className="bg-transparent text-xs font-semibold border-0 focus:ring-0 focus:outline-none cursor-pointer pr-1 text-foreground"
            >
              <option value="en">EN</option>
              <option value="fr">FR</option>
              <option value="ar">AR</option>
            </select>
          </div>

          {user ? (
            <Button asChild className="shadow-elegant">
              <Link to="/dashboard">{t("nav.dashboard")}</Link>
            </Button>
          ) : (
            <>
              <Button variant="outline" asChild className="hidden sm:inline-flex">
                <Link to="/login">{t("nav.login")}</Link>
              </Button>
              <Button asChild className="shadow-elegant">
                <Link to="/register">{t("nav.signup")}</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
