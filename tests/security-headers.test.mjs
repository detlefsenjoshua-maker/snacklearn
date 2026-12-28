import assert from "node:assert/strict";
import test from "node:test";
import nextConfig from "../next.config.ts";

async function headersFor(source) {
  const routes = await nextConfig.headers();
  const route = routes.find((item) => item.source === source);
  assert.ok(route, `Keine Header-Route für ${source}`);
  return Object.fromEntries(route.headers.map((header) => [header.key, header.value]));
}

test("setzt grundlegende Browser-Schutzheader für alle Routen", async () => {
  const headers = await headersFor("/(.*)");
  assert.equal(headers["X-Content-Type-Options"], "nosniff");
  assert.equal(headers["X-Frame-Options"], "DENY");
  assert.equal(headers["Referrer-Policy"], "strict-origin-when-cross-origin");
  const permissions = headers["Permissions-Policy"];
  for (const feature of ["camera=()", "microphone=()", "geolocation=()", "payment=()", "usb=()"]) {
    assert.ok(permissions.includes(feature), feature);
  }
  assert.ok(!permissions.includes("browsing-topics"));
});

test("verhindert Caching des benutzerbezogenen State-Endpunkts", async () => {
  const headers = await headersFor("/api/state");
  assert.equal(headers["Cache-Control"], "no-store, max-age=0");
  assert.equal(headers.Pragma, "no-cache");
});

test("verhindert Caching der lokalen KI-Konfiguration und Entwürfe", async () => {
  const headers = await headersFor("/api/ai/course");
  assert.equal(headers["Cache-Control"], "no-store, max-age=0");
  assert.equal(headers.Pragma, "no-cache");
});

test("erzwingt Service-Worker-Updates und beschränkt dessen Skriptquellen", async () => {
  const headers = await headersFor("/sw.js");
  assert.equal(headers["Content-Type"], "application/javascript; charset=utf-8");
  assert.equal(headers["Cache-Control"], "no-cache, no-store, must-revalidate");
  assert.equal(headers["Content-Security-Policy"], "default-src 'self'; script-src 'self'; connect-src 'self'");
});
