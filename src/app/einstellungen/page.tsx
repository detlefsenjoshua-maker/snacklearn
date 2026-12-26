import { DataTransfer } from "@/components/settings/DataTransfer";
import { ProfileSettings } from "@/components/profiles/ProfileSettings";
import { PlanOverview } from "@/components/settings/PlanOverview";

export default function EinstellungenPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Einstellungen</h1>
        <p className="mt-1 text-zinc-500">
          Verwalte deine lokalen Daten und bereite die Umstellung auf ein
          Benutzerkonto vor.
        </p>
      </div>
      <ProfileSettings />
      <PlanOverview />
      <DataTransfer />
      <section className="rounded-2xl border border-zinc-200 bg-white p-6 text-sm leading-relaxed text-zinc-500 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="mb-2 font-semibold text-zinc-900 dark:text-zinc-100">
          Aktueller Speicherort
        </h2>
        Lernstände liegen im localStorage dieses Browsers; Originaldateien und
        Volltexte liegen bei Verfügbarkeit in IndexedDB. Ein JSON-Export enthält
        Metadaten und Textvorschauen, aber keine Originaldateien. Sichere daher
        wichtige Dokumente zusätzlich, bevor du Browserdaten löschst.
      </section>
    </div>
  );
}
