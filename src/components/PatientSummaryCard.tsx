import { Button } from "@/components/ui/button";
import { format, differenceInYears } from "date-fns";
import { User, Calendar as CalendarIcon, Droplets, Clock } from "lucide-react";
import { Link } from "@tanstack/react-router";

interface PatientSummaryCardProps {
  patient: {
    id: string;
    full_name: string;
    medical_record_number: string;
    date_of_birth?: string | null;
    blood_type?: string | null;
  };
  lastVisit?: string | null;
  nextAppointment?: string | null;
}

export function PatientSummaryCard({ patient, lastVisit, nextAppointment }: PatientSummaryCardProps) {
  const age = patient.date_of_birth ? differenceInYears(new Date(), new Date(patient.date_of_birth)) : 'Unknown';

  return (
    <div className="glass-card rounded-2xl p-5 relative overflow-hidden group border border-slate-100 hover:border-blue-100 transition-colors">
      <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-bl-full -z-10 transition-transform group-hover:scale-110"></div>
      
      <div className="flex items-start gap-4 mb-4">
        <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
          <User className="w-6 h-6" />
        </div>
        <div>
          <h3 className="font-bold text-lg">{patient.full_name}</h3>
          <p className="text-xs text-muted-foreground font-mono bg-slate-100 px-2 py-0.5 rounded-full w-fit mt-1">
            MRN: {patient.medical_record_number}
          </p>
        </div>
      </div>

      <div className="space-y-2 text-sm mb-5">
        <div className="flex justify-between border-b border-slate-50 pb-2">
          <span className="text-muted-foreground">DOB / Age:</span>
          <span className="font-medium">{patient.date_of_birth ? format(new Date(patient.date_of_birth), "MM/dd/yyyy") : 'N/A'} ({age})</span>
        </div>
        <div className="flex justify-between border-b border-slate-50 pb-2">
          <span className="text-muted-foreground flex items-center gap-1"><Droplets className="w-3 h-3"/> Blood Type:</span>
          <span className="font-medium text-red-600">{patient.blood_type || 'Unknown'}</span>
        </div>
        <div className="flex justify-between border-b border-slate-50 pb-2">
          <span className="text-muted-foreground flex items-center gap-1"><Clock className="w-3 h-3"/> Last Visit:</span>
          <span className="font-medium">{lastVisit ? format(new Date(lastVisit), "MM/dd/yyyy") : 'Never'}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground flex items-center gap-1"><CalendarIcon className="w-3 h-3"/> Next Appt:</span>
          <span className="font-medium text-blue-600">{nextAppointment ? format(new Date(nextAppointment), "MM/dd/yyyy") : 'None'}</span>
        </div>
      </div>

      <div className="flex gap-2">
        <Link to="/patients/$id" params={{ id: patient.id }} className="flex-1">
           <Button variant="outline" className="w-full text-xs h-8">View Details</Button>
        </Link>
        <Link to="/appointments" className="flex-1">
           <Button className="w-full text-xs h-8">Book Appt</Button>
        </Link>
      </div>
    </div>
  );
}
