import assert from "node:assert/strict";
import test from "node:test";
import {
  PLAN_CATALOG,
  evaluatePlanLimit,
  getPlan,
  hasPlanFeature,
} from "../src/lib/entitlements.ts";

const localFeatures = [
  "local-learning",
  "local-documents",
  "local-profiles",
  "offline-pwa",
  "exam-plans",
];

test("definiert eindeutige Tarife mit ehrlicher Verfügbarkeit", () => {
  assert.deepEqual(PLAN_CATALOG.map((plan) => plan.id), ["free", "pro", "enterprise"]);
  assert.equal(new Set(PLAN_CATALOG.map((plan) => plan.id)).size, PLAN_CATALOG.length);
  assert.equal(getPlan("free").availability, "local-available");
  assert.equal(getPlan("free").billingRequirement, "none");
  assert.equal(getPlan("pro").availability, "external-required");
  assert.equal(getPlan("pro").billingRequirement, "payment-provider");
  assert.equal(getPlan("enterprise").billingRequirement, "contract");
  assert.throws(() => getPlan("unbekannt"), /Unbekannter Tarif/);
});

test("enthält lokale Funktionen in jedem Tarif ohne externe Freischaltung", () => {
  for (const plan of PLAN_CATALOG) {
    for (const feature of localFeatures) {
      assert.equal(hasPlanFeature(plan.id, feature), true, `${plan.id}: ${feature}`);
    }
  }
  assert.equal(hasPlanFeature("free", "cloud-sync"), false);
  assert.equal(hasPlanFeature("free", "ai-generation"), false);
  assert.equal(hasPlanFeature("pro", "cloud-sync"), true);
  assert.equal(hasPlanFeature("pro", "ai-generation"), true);
  assert.equal(hasPlanFeature("pro", "sso"), false);
  assert.equal(hasPlanFeature("enterprise", "sso"), true);
  assert.equal(hasPlanFeature("enterprise", "audit-logs"), true);
});

test("begrenzt externe Free-Nutzung auf null und rechnet Pro-Restkontingente", () => {
  assert.deepEqual(evaluatePlanLimit("free", "cloud-documents", 0), {
    allowed: false,
    limit: 0,
    remaining: 0,
  });
  assert.deepEqual(evaluatePlanLimit("pro", "ai-generations-per-month", 25), {
    allowed: true,
    limit: 100,
    remaining: 75,
  });
  assert.deepEqual(evaluatePlanLimit("pro", "ai-generations-per-month", 100), {
    allowed: false,
    limit: 100,
    remaining: 0,
  });
  assert.deepEqual(evaluatePlanLimit("pro", "cloud-profiles", 4), {
    allowed: false,
    limit: 3,
    remaining: 0,
  });
});

test("kennzeichnet Enterprise-Limits als vertraglich individuell statt technisch unlimited", () => {
  assert.deepEqual(evaluatePlanLimit("enterprise", "cloud-documents", 10000), {
    allowed: true,
    limit: null,
    remaining: null,
  });
  assert.equal(getPlan("enterprise").availability, "external-required");
});

test("weist ungültige Nutzung und unbekannte Limits zurück", () => {
  assert.throws(() => evaluatePlanLimit("pro", "cloud-documents", -1), /nicht negative ganze Zahl/);
  assert.throws(() => evaluatePlanLimit("pro", "cloud-documents", 1.5), /nicht negative ganze Zahl/);
  assert.throws(() => evaluatePlanLimit("pro", "unbekannt", 0), /Unbekanntes Tariflimit/);
});
