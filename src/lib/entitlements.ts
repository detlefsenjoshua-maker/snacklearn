export type PlanId = "free" | "pro" | "enterprise";

export type PlanFeature =
  | "local-learning"
  | "local-documents"
  | "local-profiles"
  | "offline-pwa"
  | "exam-plans"
  | "cloud-sync"
  | "ai-generation"
  | "priority-support"
  | "sso"
  | "audit-logs";

export type PlanLimitKey = "cloud-profiles" | "cloud-documents" | "ai-generations-per-month";

export type PlanLimits = Record<PlanLimitKey, number | null>;

export interface PlanDefinition {
  id: PlanId;
  name: string;
  description: string;
  priceLabel: string;
  availability: "local-available" | "external-required";
  billingRequirement: "none" | "payment-provider" | "contract";
  features: readonly PlanFeature[];
  limits: PlanLimits;
}

export interface LimitDecision {
  allowed: boolean;
  limit: number | null;
  remaining: number | null;
}

const localFeatures: readonly PlanFeature[] = [
  "local-learning",
  "local-documents",
  "local-profiles",
  "offline-pwa",
  "exam-plans",
];

export const PLAN_CATALOG: readonly PlanDefinition[] = [
  {
    id: "free",
    name: "Free",
    description: "Lokales Lernen und lokale Profile ohne Cloud- oder KI-Kosten.",
    priceLabel: "Kostenlos",
    availability: "local-available",
    billingRequirement: "none",
    features: localFeatures,
    limits: {
      "cloud-profiles": 0,
      "cloud-documents": 0,
      "ai-generations-per-month": 0,
    },
  },
  {
    id: "pro",
    name: "Pro",
    description: "Vorgesehener Tarif für Cloud-Synchronisation und echte KI-Generierung.",
    priceLabel: "Preis und Checkout offen",
    availability: "external-required",
    billingRequirement: "payment-provider",
    features: [...localFeatures, "cloud-sync", "ai-generation", "priority-support"],
    limits: {
      "cloud-profiles": 3,
      "cloud-documents": 250,
      "ai-generations-per-month": 100,
    },
  },
  {
    id: "enterprise",
    name: "Enterprise",
    description: "Vorgesehener Vertragstarif mit SSO, Audit-Logs und individuellen Limits.",
    priceLabel: "Vertrag und Konditionen offen",
    availability: "external-required",
    billingRequirement: "contract",
    features: [...localFeatures, "cloud-sync", "ai-generation", "priority-support", "sso", "audit-logs"],
    limits: {
      "cloud-profiles": null,
      "cloud-documents": null,
      "ai-generations-per-month": null,
    },
  },
];

export function getPlan(planId: PlanId): PlanDefinition {
  const plan = PLAN_CATALOG.find((item) => item.id === planId);
  if (!plan) throw new Error("Unbekannter Tarif.");
  return plan;
}

export function hasPlanFeature(planId: PlanId, feature: PlanFeature): boolean {
  return getPlan(planId).features.includes(feature);
}

export function evaluatePlanLimit(
  planId: PlanId,
  limitKey: PlanLimitKey,
  used: number
): LimitDecision {
  if (!Number.isInteger(used) || used < 0) {
    throw new Error("Die Nutzung muss eine nicht negative ganze Zahl sein.");
  }
  const limit = getPlan(planId).limits[limitKey];
  if (limit === undefined) throw new Error("Unbekanntes Tariflimit.");
  if (limit === null) return { allowed: true, limit: null, remaining: null };
  return {
    allowed: used < limit,
    limit,
    remaining: Math.max(0, limit - used),
  };
}
