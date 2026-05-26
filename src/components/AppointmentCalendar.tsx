import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  format,
  isSameMonth,
  isSameDay,
  addMonths,
  subMonths
} from "date-fns";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { type Appointment } from "./AppointmentTable";

interface AppointmentCalendarProps {
  appointments: Appointment[];
  role: "admin" | "doctor" | "nurse" | "patient" | null;
}

export function AppointmentCalendar({ appointments, role }: AppointmentCalendarProps) {
  const [currentDate, setCurrentDate] = useState(new Date());

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const startDate = startOfWeek(monthStart);
  const endDate = endOfWeek(monthEnd);

  const days = eachDayOfInterval({ start: startDate, end: endDate });

  const getAppointmentsForDay = (day: Date) => {
    return appointments.filter((appt) => isSameDay(new Date(appt.scheduled_at), day));
  };

  const getStatusColor = (status: Appointment["status"]) => {
    switch (status) {
      case "scheduled":
        return "bg-amber-500 hover:bg-amber-600";
      case "completed":
        return "bg-emerald-500 hover:bg-emerald-600";
      case "cancelled":
        return "bg-rose-500 hover:bg-rose-600";
      case "no-show":
        return "bg-slate-500 hover:bg-slate-600";
      default:
        return "bg-primary";
    }
  };

  return (
    <div className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-950 p-6 shadow-sm">
      {/* Calendar Header Controls */}
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wide">
          {format(currentDate, "MMMM yyyy")}
        </h3>
        <div className="flex gap-2">
          <Button variant="outline" size="icon" onClick={() => setCurrentDate(subMonths(currentDate, 1))}>
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <Button variant="outline" size="icon" onClick={() => setCurrentDate(addMonths(currentDate, 1))}>
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Weekday Names Header */}
      <div className="grid grid-cols-7 gap-1 text-center font-bold text-xs uppercase text-slate-400 mb-2">
        <div>Sun</div>
        <div>Mon</div>
        <div>Tue</div>
        <div>Wed</div>
        <div>Thu</div>
        <div>Fri</div>
        <div>Sat</div>
      </div>

      {/* Days Grid */}
      <div className="grid grid-cols-7 gap-2">
        {days.map((day, idx) => {
          const appts = getAppointmentsForDay(day);
          const isCurrentMonth = isSameMonth(day, currentDate);
          return (
            <div
              key={idx}
              className={`min-h-[100px] border border-slate-100 dark:border-slate-800 rounded-xl p-2 flex flex-col justify-between transition-all ${
                isCurrentMonth
                  ? "bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  : "bg-slate-50/50 dark:bg-slate-900/30 text-slate-400"
              }`}
            >
              {/* Day Number Label */}
              <div className="text-right text-xs font-semibold mb-1">
                {format(day, "d")}
              </div>

              {/* Day Appointments List */}
              <div className="flex-1 space-y-1">
                {appts.slice(0, 3).map((appt) => (
                  <div key={appt.id}>
                    {role !== "patient" && appt.patient ? (
                      <Link
                        to="/patients/$id"
                        params={{ id: appt.patient_id }}
                        className={`block text-[10px] font-bold text-white px-1.5 py-0.5 rounded truncate transition-all ${getStatusColor(
                          appt.status
                        )}`}
                        title={`${appt.patient.full_name} - ${appt.reason}`}
                      >
                        {format(new Date(appt.scheduled_at), "h:mm a")} {appt.patient.full_name}
                      </Link>
                    ) : (
                      <div
                        className={`text-[10px] font-bold text-white px-1.5 py-0.5 rounded truncate ${getStatusColor(
                          appt.status
                        )}`}
                        title={appt.reason}
                      >
                        {format(new Date(appt.scheduled_at), "h:mm a")}
                      </div>
                    )}
                  </div>
                ))}
                {appts.length > 3 && (
                  <div className="text-[10px] text-slate-400 font-semibold text-center mt-1">
                    +{appts.length - 3} more
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
