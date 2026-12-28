import { CalendarView } from "@/components/kalender/CalendarView";

export default function KalenderPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Lernplan-Kalender</h1>
        <p className="mt-1 text-zinc-500">
          Klausurertermine und Abgaben eintragen – dein Lernplan richtet sich
          danach aus. Jedes Fach hat seinen eigenen Kalender-Abschnitt.
        </p>
      </div>
      <CalendarView />
    </div>
  );
}
