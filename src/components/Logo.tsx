import { Stethoscope } from "lucide-react";
import { Link } from "@tanstack/react-router";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link to="/" className={`flex items-center gap-2 font-extrabold text-2xl tracking-tight ${className}`}>
      <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center shadow-elegant">
        <Stethoscope className="text-white w-5 h-5" />
      </div>
      <span className="gradient-text">EL ayada</span>
    </Link>
  );
}
