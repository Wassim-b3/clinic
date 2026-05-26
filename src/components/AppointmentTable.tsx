import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Calendar, CheckCircle2, XCircle, Eye, Edit } from "lucide-react";
import { format } from "date-fns";

export interface Appointment {
  id: string;
  scheduled_at: string;
  reason: string;
  status: "scheduled" | "completed" | "cancelled" | "no-show";
  duration_minutes: number;
  patient_id: string;
  patient?: {
    id: string;
    full_name: string;
  };
}

interface AppointmentTableProps {
  appointments: Appointment[];
  role: "admin" | "doctor" | "nurse" | "patient" | null;
  onEdit?: (appt: Appointment) => void;
  onCancel?: (id: string) => void;
  onComplete?: (id: string) => void;
  onNoShow?: (id: string) => void;
}

export function AppointmentTable({
  appointments,
  role,
  onEdit,
  onCancel,
  onComplete,
  onNoShow,
}: AppointmentTableProps) {
  const getStatusBadge = (status: Appointment["status"]) => {
    switch (status) {
      case "scheduled":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            Scheduled
          </span>
        );
      case "completed":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            Completed
          </span>
        );
      case "cancelled":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 border border-rose-200">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
            Cancelled
          </span>
        );
      case "no-show":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-800 border border-slate-200">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
            No-Show
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-950 shadow-sm">
      <table className="w-full text-sm text-left rtl:text-right text-slate-500 dark:text-slate-400">
        <thead className="text-xs uppercase bg-slate-50 dark:bg-slate-900/50 text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
          <tr>
            <th className="px-6 py-4 font-semibold">Date & Time</th>
            <th className="px-6 py-4 font-semibold">Patient</th>
            <th className="px-6 py-4 font-semibold">Reason</th>
            <th className="px-6 py-4 font-semibold">Status</th>
            <th className="px-6 py-4 font-semibold text-center">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {appointments.length === 0 ? (
            <tr>
              <td colSpan={5} className="px-6 py-12 text-center text-slate-400">
                <Calendar className="w-8 h-8 mx-auto mb-3 opacity-40 text-slate-500" />
                No appointments matched your filter criteria.
              </td>
            </tr>
          ) : (
            appointments.map((appt) => (
              <tr
                key={appt.id}
                className="hover:bg-slate-50/50 dark:hover:bg-slate-900/30 transition-colors"
              >
                <td className="px-6 py-4 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                  {format(new Date(appt.scheduled_at), "PPP p")}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {role !== "patient" && appt.patient ? (
                    <Link
                      to="/patients/$id"
                      params={{ id: appt.patient_id }}
                      className="text-primary hover:underline font-semibold"
                    >
                      {appt.patient.full_name}
                    </Link>
                  ) : (
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {appt.patient?.full_name || "Self"}
                    </span>
                  )}
                </td>
                <td className="px-6 py-4 text-slate-600 dark:text-slate-300">
                  {appt.reason}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {getStatusBadge(appt.status)}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-center">
                  <div className="flex items-center justify-center gap-2">
                    {role !== "patient" && appt.patient && (
                      <Button
                        size="sm"
                        variant="ghost"
                        asChild
                        className="h-8 px-2"
                        title="View Patient Details"
                      >
                        <Link to="/patients/$id" params={{ id: appt.patient_id }}>
                          <Eye className="w-4 h-4 text-slate-500" />
                        </Link>
                      </Button>
                    )}

                    {appt.status === "scheduled" && role !== "patient" && (
                      <>
                        {onComplete && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 px-2 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/20"
                            onClick={() => onComplete(appt.id)}
                            title="Mark as Completed"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                          </Button>
                        )}
                        {onCancel && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 px-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20"
                            onClick={() => onCancel(appt.id)}
                            title="Cancel Appointment"
                          >
                            <XCircle className="w-4 h-4" />
                          </Button>
                        )}
                        {onEdit && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 px-2 text-primary"
                            onClick={() => onEdit(appt)}
                            title="Reschedule"
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                        )}
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
