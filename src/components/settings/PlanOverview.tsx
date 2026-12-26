import {
  PLAN_CATALOG,
  type PlanFeature,
  type PlanLimitKey,
} from "@/lib/entitlements";

const featureLabels: Record<PlanFeature, string> = {
  "local-learning": "Lokale Lerneinheiten, Quizze und Wiederholungen",
  "local-documents": "Lokale Dokumentenverarbeitung",
  "local-profiles": "Lokale Lernprofile",
  "offline-pwa": "Offline-PWA",
  "exam-plans": "Klausur-Lernpläne",
  "cloud-sync": "Cloud-Synchronisation",
  "ai-generation": "Echte KI-Kurserstellung",
  "priority-support": "Priorisierter Support",
  sso: "Single Sign-on",
  "audit-logs": "Audit-Logs",
};

const limitLabels: Record<PlanLimitKey, string> = {
  "cloud-profiles": "Cloud-Profile",
  "cloud-documents": "Cloud-Dokumente",
  "ai-generations-per-month": "KI-Generierungen pro Monat",
};

function formatLimit(value: number | null): string {
  if (value === null) return "Individuell im Vertrag";
  if (value === 0) return "Nicht enthalten";
  return `${value}`;
}

export function PlanOverview() {
  return (
    <section aria-labelledby="plan-overview-title" className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <div>
        <h2 id="plan-overview-title" className="font-semibold text-zinc-900 dark:text-zinc-100">
          Tarifübersicht und Berechtigungsvertrag
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-zinc-500">
          Die Übersicht dokumentiert Leistungsgrenzen. Sie schaltet keine kostenpflichtigen Funktionen frei.
        </p>
      </div>

      <p role="note" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-relaxed text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
        Pro und Enterprise sind noch nicht konfiguriert. Es gibt keinen Checkout, keine Zahlung,
        kein echtes Abo und keine Enterprise-Buchung. Lokale Funktionen bleiben unabhängig davon nutzbar.
      </p>

      <div className="grid gap-4 lg:grid-cols-3">
        {PLAN_CATALOG.map((plan) => (
          <article key={plan.id} className="flex flex-col rounded-xl border border-zinc-200 p-4 dark:border-zinc-700">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-semibold">{plan.name}</h3>
                <p className="mt-1 text-sm text-zinc-500">{plan.priceLabel}</p>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${plan.availability === "local-available" ? "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-200" : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"}`}>
                {plan.availability === "local-available" ? "Lokal verfügbar" : "Extern erforderlich"}
              </span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-zinc-500">{plan.description}</p>
            <ul className="mt-4 flex-1 space-y-2 text-sm">
              {plan.features.map((feature) => (
                <li key={feature} className="flex gap-2">
                  <span aria-hidden="true" className={localFeature(feature) ? "text-green-600" : "text-zinc-400"}>•</span>
                  <span>{featureLabels[feature]}</span>
                  {!localFeature(feature) && <span className="text-xs text-zinc-400">(offen)</span>}
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-2 border-t border-zinc-200 pt-4 text-xs dark:border-zinc-700">
              {(Object.keys(limitLabels) as PlanLimitKey[]).map((key) => (
                <div key={key} className="flex justify-between gap-3">
                  <dt className="text-zinc-500">{limitLabels[key]}</dt>
                  <dd className="text-right font-medium">{formatLimit(plan.limits[key])}</dd>
                </div>
              ))}
            </dl>
          </article>
        ))}
      </div>
    </section>
  );
}

function localFeature(feature: PlanFeature): boolean {
  return ["local-learning", "local-documents", "local-profiles", "offline-pwa", "exam-plans"].includes(feature);
}
