import { DataTransfer } from "@/components/settings/DataTransfer";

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
      <DataTransfer />
      <section className="rounded-2xl border border-zinc-200 bg-white p-6 text-sm leading-relaxed text-zinc-500 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="mb-2 font-semibold text-zinc-900 dark:text-zinc-100">
          Aktueller Speicherort
        </h2>
        Deine Daten liegen derzeit ausschließlich im localStorage dieses
        Browsers. Ein Export ist daher besonders wichtig, bevor du den Browser
        wechselst oder Browserdaten löschst.
      </section>
    </div>
  );
}
