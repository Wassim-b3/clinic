import { useState, useEffect } from "react";
import { Command } from "cmdk";
import { Search, User, Calendar, Pill, FileText } from "lucide-react";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<{ type: string; item: any }[]>([]);
  const navigate = useNavigate();

  // Toggle the menu when ⌘K is pressed
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  useEffect(() => {
    if (query.length < 2) {
      setResults([]);
      return;
    }

    const search = async () => {
      const [patients, appts] = await Promise.all([
        supabase.from("patients").select("id, full_name, medical_record_number").ilike("full_name", `%${query}%`).limit(3),
        supabase.from("appointments").select("id, scheduled_at, reason, patients(full_name)").ilike("reason", `%${query}%`).limit(3)
      ]);

      const items: { type: string; item: any }[] = [];
      patients.data?.forEach(p => items.push({ type: 'patient', item: p }));
      appts.data?.forEach(a => items.push({ type: 'appointment', item: a }));
      
      setResults(items);
    };

    const debounce = setTimeout(() => search(), 300);
    return () => clearTimeout(debounce);
  }, [query]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-start justify-center pt-[15vh]">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-200">
        <Command label="Global Search" shouldFilter={false} className="flex flex-col">
          <div className="flex items-center border-b px-4 py-3 gap-2">
            <Search className="w-5 h-5 text-muted-foreground" />
            <Command.Input
              autoFocus
              value={query}
              onValueChange={setQuery}
              placeholder="Search patients, appointments..."
              className="flex-1 bg-transparent outline-none placeholder:text-muted-foreground text-lg"
            />
            <button onClick={() => setOpen(false)} className="text-xs border px-1.5 py-0.5 rounded text-muted-foreground hover:bg-slate-50">ESC</button>
          </div>
          <Command.List className="max-h-[300px] overflow-y-auto p-2">
            {query.length < 2 && <Command.Empty className="py-6 text-center text-sm text-muted-foreground">Type at least 2 characters to search.</Command.Empty>}
            {query.length >= 2 && results.length === 0 && <Command.Empty className="py-6 text-center text-sm text-muted-foreground">No results found.</Command.Empty>}
            
            {results.map((res, i) => (
              <Command.Item
                key={`${res.type}-${res.item.id}`}
                value={`${res.type}-${res.item.id}`}
                onSelect={() => {
                  setOpen(false);
                  if (res.type === 'patient') navigate({ to: '/patients/$id', params: { id: res.item.id } });
                  if (res.type === 'appointment') navigate({ to: '/appointments' });
                }}
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer hover:bg-slate-100 aria-selected:bg-slate-100"
              >
                {res.type === 'patient' && <User className="w-4 h-4 text-primary" />}
                {res.type === 'appointment' && <Calendar className="w-4 h-4 text-blue-500" />}
                <div>
                  <p className="font-medium text-sm">
                    {res.type === 'patient' ? res.item.full_name : res.item.patients?.full_name + ' - ' + (res.item.reason || 'Appointment')}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {res.type === 'patient' ? `MRN: ${res.item.medical_record_number}` : new Date(res.item.scheduled_at).toLocaleDateString()}
                  </p>
                </div>
              </Command.Item>
            ))}
          </Command.List>
        </Command>
      </div>
    </div>
  );
}
