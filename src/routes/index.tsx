import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/lib/auth";
import {
  CalendarCheck,
  FileText,
  Pill,
  Activity,
  Stethoscope,
  ArrowRight,
  Star,
  MapPin,
  Clock,
  Phone,
  Mail,
  Award,
  BookOpen,
  Globe,
  Heart,
  ShieldAlert,
  Layers,
  Thermometer,
  Zap
} from "lucide-react";

export const Route = createFileRoute("/")({ component: Landing });

function Landing() {
  const { t } = useTranslation();
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-300">
      <SiteHeader />
      <main className="pt-20">
        {/* Hero Section */}
        <section id="home" className="relative min-h-[90vh] flex items-center overflow-hidden py-16 lg:py-24">
          <div className="absolute inset-0 bg-gradient-to-tr from-primary/10 to-blue-500/5 pointer-events-none opacity-40 dark:opacity-20" />
          <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 relative grid md:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-bold uppercase tracking-wider">
                <span className="flex h-2 w-2 rounded-full bg-primary animate-ping" />
                {t("hero.tagline", "Premium Medical Care")}
              </div>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight">
                Dr. [Nom de l'enseigne] <br />
                <span className="text-primary">Specialist in Rheumatology and Joint Diseases</span>
              </h1>
              <p className="text-lg text-slate-600 dark:text-slate-400 leading-relaxed">
                Diagnosis and treatment of rheumatic, inflammatory, and infectious diseases affecting bones and joints with modern medical procedures like PRP therapy and localized injections.
              </p>
              
              <div className="flex flex-wrap gap-4 items-center">
                {user ? (
                  <Button size="lg" asChild className="h-14 px-8 text-md shadow-elegant hover:-translate-y-0.5 transition-all">
                    <Link to="/dashboard">
                      {t("hero.bookAppointment")} <ArrowRight className="ml-2 w-4 h-4 rtl:rotate-180" />
                    </Link>
                  </Button>
                ) : (
                  <Button size="lg" asChild className="h-14 px-8 text-md shadow-elegant hover:-translate-y-0.5 transition-all">
                    <Link to="/login">
                      {t("hero.loginSignUp")} <ArrowRight className="ml-2 w-4 h-4 rtl:rotate-180" />
                    </Link>
                  </Button>
                )}
                <div className="flex items-center gap-3">
                  
                  
                </div>
              </div>
            </div>

            {/* Premium Medical Avatar Placeholder */}
            <div className="flex justify-center relative">
              <div className="relative w-72 h-72 sm:w-96 sm:h-96 rounded-full bg-gradient-to-tr from-primary/30 to-blue-500/20 p-2 shadow-2xl flex items-center justify-center">
                <div className="w-full h-full rounded-full bg-white dark:bg-slate-900 flex items-center justify-center border-4 border-slate-100 dark:border-slate-800 shadow-inner">
                  <Activity className="w-36 h-36 text-primary" />
                </div>
                <div className="absolute -bottom-4 -right-4 bg-white dark:bg-slate-900 rounded-2xl p-4 shadow-xl flex items-center gap-3 border border-slate-200 dark:border-slate-800 z-10">
                  <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
                    <Award className="text-white w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Experience since 2000</p>
                    <p className="font-bold text-sm">Laghouat, Algeria</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* About Section */}
        <section id="about" className="py-24 bg-slate-100/50 dark:bg-slate-900/30">
          <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
            <div className="grid md:grid-cols-2 gap-12 items-center">
              <div className="space-y-6">
                <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
                  Professional Journey & Expertise
                </h2>
                <p className="text-lg text-slate-600 dark:text-slate-400 leading-relaxed">
                  Graduated as a specialist in 2000, bringing over two decades of dedicated expertise to rheumatologic care. Spent formative years in the public hospital sector (2001–2002) at Maghnia Hospital (240 beds) before establishing a premium private practice in 2003, now serving the community of Laghouat.
                </p>
                <div className="grid sm:grid-cols-2 gap-6 pt-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
                      <BookOpen className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-sm">Clinical Background</h4>
                      <p className="text-xs text-slate-500 mt-1">Specialist Degree in Rheumatology (2000)</p>
                      <p className="text-xs text-slate-500">Ex-Hospital Practitioner (Maghnia Hospital)</p>
                      <p className="text-xs text-slate-500">Private Sector Specialist since 2003</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
                      <Layers className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-sm">Core Clinical Focus</h4>
                      <p className="text-xs text-slate-500 mt-1">Comprehensive Joint Examination</p>
                      <p className="text-xs text-slate-500">Mobility & Muscle Strength Assessment</p>
                      <p className="text-xs text-slate-500">Detailed Patient Medical History Mapping</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6">
                {[
                  { count: "23+", label: "Years of Experience" },
                  { count: "15k+", label: "Happy Patients" },
                  { count: "Private", label: "Sector Since 2003" },
                  { count: "Periodic", label: "Follow-up (1-3 Mos)" },
                ].map((stat, i) => (
                  <div key={i} className="bg-white dark:bg-slate-900 rounded-2xl p-6 text-center shadow-md border border-slate-100 dark:border-slate-800 hover:border-primary/20 transition-all duration-300">
                    <p className="text-3xl font-extrabold text-primary">{stat.count}</p>
                    <p className="text-sm text-slate-500 mt-2 font-semibold">{stat.label}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Services & Specialized Care Section */}
        <section id="services" className="py-24">
          <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
            <div className="text-center max-w-2xl mx-auto mb-16">
              <p className="text-sm uppercase tracking-widest text-primary font-bold mb-3">
                Medical Services
              </p>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
                Specialized Diagnostic & Therapeutic Procedures
              </h2>
              <p className="text-slate-500 mt-2">
                Advanced interventions and targeted treatments tailored to bone, joint, and inflammatory conditions.
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                { icon: Stethoscope, title: "Targeted Injections", desc: "Expert administration of Intra-articular, peri-articular, and intradural injections for localized pain and inflammation management." },
                { icon: Zap, title: "PRP Joint Therapy", desc: "Advanced Platelet-Rich Plasma (PRP) intra-articular therapy to stimulate natural healing and joint tissue recovery." },
                { icon: Pill, title: "Medical Therapeutics", desc: "Customized treatment plans utilizing advanced pain management, anti-inflammatories, and immunomodulatory therapies." },
                { icon: FileText, title: "Biological Investigations", desc: "In-depth testing including inflammatory markers (ESR, CRP, Protein Electrophoresis), CBC, Vitamin D3, and immunological profiling." },
                { icon: Activity, title: "Advanced Radiology", desc: "Coordination and assessment of joint ultrasounds, standard X-rays, osteoarticular CT scans, MRIs, and Bone Density (DMO) measurements." },
                { icon: Heart, title: "Regular Follow-Ups", desc: "Structured patient monitoring with monthly biological or radiological checkups, scaling to every 3 months based on condition stability." },
                { icon: Thermometer, title: "Clinical Examination", desc: "Thorough monitoring of vitals, weight, mobility, joint flexibility, consciousness, and overall physical condition." },
                { icon: ShieldAlert, title: "Infectious & Rheumatic Care", desc: "Expert diagnosis and containment of complex infectious bone diseases and systemic rheumatologic conditions." },
              ].map((service, i) => (
                <div key={i} className="bg-white dark:bg-slate-900 rounded-2xl p-6 hover:-translate-y-1.5 transition-all duration-300 border border-slate-100 dark:border-slate-800 hover:border-primary/20 flex flex-col justify-between shadow-sm">
                  <div>
                    <div className="w-12 h-12 rounded-xl bg-primary flex items-center justify-center mb-6 text-white shadow-md shadow-primary/20">
                      <service.icon className="w-6 h-6" />
                    </div>
                    <h3 className="font-bold text-lg mb-3">{service.title}</h3>
                    <p className="text-sm text-slate-500 leading-relaxed">{service.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Clinic Information & Location Section */}
        <section id="contact" className="py-24 bg-slate-100/50 dark:bg-slate-900/30">
          <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
            <div className="grid lg:grid-cols-2 gap-12 items-stretch">
              <div className="space-y-8 flex flex-col justify-between">
                <div>
                  <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
                    Clinic Information
                  </h2>
                  <p className="text-slate-500 mt-2">
                    Our private practice is open to receive patients, map medical records, and conduct thorough clinical tests.
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center gap-4 p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                    <MapPin className="w-6 h-6 text-primary flex-shrink-0" />
                    <div>
                      <p className="text-xs text-slate-400 font-semibold">{t("info.address", "Address")}</p>
                      <p className="text-sm font-semibold">Gharbia - à côté de La Poste, Laghouat, Algeria</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                    <Clock className="w-6 h-6 text-primary flex-shrink-0" />
                    <div>
                      <p className="text-xs text-slate-400 font-semibold">{t("info.hours", "Working Hours")}</p>
                      <p className="text-sm font-semibold">Saturday - Wednesday: 8:00 AM - 1:00 PM</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                    <Phone className="w-6 h-6 text-primary flex-shrink-0" />
                    <div>
                      <p className="text-xs text-slate-400 font-semibold">{t("info.phone", "Phone")}</p>
                      <p className="text-sm font-semibold">+213 663 22 14 38</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                    <Mail className="w-6 h-6 text-primary flex-shrink-0" />
                    <div>
                      <p className="text-xs text-slate-400 font-semibold">{t("info.email", "Email")}</p>
                      <p className="text-sm font-semibold">contact@dr-rheumo-laghouat.dz</p>
                    </div>
                  </div>
                </div>

                <div className="bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900 p-4 rounded-xl">
                  <p className="text-xs font-bold text-rose-600 uppercase tracking-widest mb-1">Clinic Notice</p>
                  <p className="text-sm font-semibold text-rose-800 dark:text-rose-300">Initial consults require complete history tracing (Previous treatments, drug allergies, and birth metrics).</p>
                </div>
              </div>

              {/* Map View pointing to Mâamoura, Laghouat */}
{/* Map View pointing to Mâamoura, Laghouat */}
{/* Map View pointing to Mâamoura, Laghouat */}
          {/* Map View pointing to the specified coordinates in Laghouat */}
<div className="relative rounded-3xl overflow-hidden shadow-xl border border-slate-200 dark:border-slate-800 min-h-[350px] bg-slate-100">
  <iframe
    src="https://maps.google.com/maps?q=33.804022,2.879472&z=17&output=embed"
    className="w-full h-full min-h-[400px] border-0 absolute inset-0"
    allowFullScreen={true}
    loading="lazy"
    referrerPolicy="no-referrer-when-downgrade"
  ></iframe>
</div>
            </div>
          </div>
        </section>

        

        {/* Footer */}
        <footer className="py-12 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
          <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 flex flex-col sm:flex-row items-center justify-between gap-6 text-sm text-slate-500">
            <p>© {new Date().getFullYear()} wassim-S. All rights reserved.</p>
            
          </div>
        </footer>
      </main>
    </div>
  );
}