import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("Manifest und App-Icons erfüllen die PWA-Grundlagen", () => {
  const manifest = JSON.parse(read("public/manifest.json"));
  assert.equal(manifest.id, "/");
  assert.equal(manifest.scope, "/");
  assert.equal(manifest.start_url, "/");
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.orientation, "any");
  assert.equal(manifest.prefer_related_applications, false);
  assert.deepEqual(manifest.icons.map((icon) => icon.sizes), ["192x192", "512x512"]);

  for (const icon of manifest.icons) {
    const data = readFileSync(new URL(`../public${icon.src}`, import.meta.url));
    const expected = Number.parseInt(icon.sizes, 10);
    assert.equal(data.readUInt32BE(16), expected);
    assert.equal(data.readUInt32BE(20), expected);
    assert.ok(icon.purpose.includes("maskable"));
  }
});

test("Service Worker ist valide und die App-Shell verweist auf vorhandene Routen", () => {
  const source = read("public/sw.js");
  new vm.Script(source);
  assert.ok(source.includes('snacklearn-v10'));
  assert.ok(source.includes('url.pathname.startsWith("/api/")'));
  assert.ok(source.includes("Promise.allSettled"));

  for (const route of ["/", "/faecher", "/lernen", "/kalender", "/upload", "/einstellungen", "/login"]) {
    const file = route === "/" ? "src/app/page.tsx" : `src/app${route}/page.tsx`;
    assert.ok(existsSync(new URL(`../${file}`, import.meta.url)), file);
  }
});

test("Service Worker umgeht APIs und liefert Offline-Navigation aus dem Cache", async () => {
  const handlers = {};
  const cached = { text: async () => "offline page" };
  const cache = { match: async () => cached, put: async () => undefined };
  const context = {
    URL,
    Promise,
    self: {
      location: { origin: "https://snacklearn.test" },
      addEventListener: (type, handler) => { handlers[type] = handler; },
    },
    caches: { open: async () => cache },
    fetch: async () => { throw new Error("offline"); },
  };
  vm.runInNewContext(read("public/sw.js"), context);

  let apiHandled = false;
  handlers.fetch({
    request: { method: "GET", url: "https://snacklearn.test/api/state", mode: "same-origin" },
    respondWith: () => { apiHandled = true; },
  });
  assert.equal(apiHandled, false);

  let responsePromise;
  handlers.fetch({
    request: { method: "GET", url: "https://snacklearn.test/lernen?modus=quiz", mode: "navigate" },
    respondWith: (value) => { responsePromise = value; },
  });
  const response = await responsePromise;
  assert.equal(await response.text(), "offline page");
});

test("Service Worker precached App-Shell und referenzierte Next-Assets", async () => {
  const handlers = {};
  const addedAssets = [];
  let skipped = false;
  const cache = {
    addAll: async () => undefined,
    add: async (asset) => { addedAssets.push(asset); },
    match: async () => ({
      text: async () => '<script src="/_next/static/chunk.js"></script><link href="/_next/static/app.css" rel="stylesheet">',
    }),
  };
  const context = {
    URL,
    Promise,
    self: {
      location: { origin: "https://snacklearn.test" },
      addEventListener: (type, handler) => { handlers[type] = handler; },
      skipWaiting: async () => { skipped = true; },
    },
    caches: { open: async () => cache },
  };
  vm.runInNewContext(read("public/sw.js"), context);
  let installPromise;
  handlers.install({ waitUntil: (value) => { installPromise = value; } });
  await installPromise;

  assert.equal(skipped, true);
  assert.ok(addedAssets.includes("/_next/static/chunk.js"));
  assert.ok(addedAssets.includes("/_next/static/app.css"));
});

test("Layout enthält Skip-Link, Hauptlandmarke und tastaturfeste Navigation", () => {
  const layout = read("src/app/layout.tsx");
  const navbar = read("src/components/layout/Navbar.tsx");
  const styles = read("src/app/globals.css");
  assert.ok(layout.includes('href="#main-content"'));
  assert.ok(layout.includes('id="main-content"'));
  assert.ok(layout.includes("RouteTitle"));
  assert.ok(navbar.includes('aria-label="Hauptnavigation"'));
  assert.ok(navbar.includes('aria-current={active ? "page" : undefined}'));
  assert.ok(styles.includes(":focus-visible"));
  assert.ok(styles.includes("prefers-reduced-motion: reduce"));
});

test("Installationshinweis ist plattformneutral und enthält den macOS-Safari-Weg", () => {
  const source = read("src/components/pwa/PwaInstallPrompt.tsx");
  assert.ok(!source.includes("Android-Gerät"));
  assert.ok(source.includes("Zum Dock hinzufügen"));
  assert.ok(source.includes("isMacSafari"));
  assert.ok(source.includes("Direkt über den Browser auf deinem Gerät"));
});

test("Lernmodi besitzen Tab-Semantik und Tastatursteuerung", () => {
  const source = read("src/app/lernen/page.tsx");
  assert.ok(source.includes('role="tablist"'));
  assert.ok(source.includes('role="tab"'));
  assert.ok(source.includes('role="tabpanel"'));
  assert.ok(source.includes("ArrowRight"));
  assert.ok(source.includes("ArrowLeft"));
  assert.ok(source.includes("Home"));
  assert.ok(source.includes("End"));
});
