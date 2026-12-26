import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

async function source(path) {
  return readFile(new URL(`../${path}`, import.meta.url), "utf8");
}

test("Profilwechsel besitzt einen zugänglichen Namen und eine Verarbeitungssperre", async () => {
  const switcher = await source("src/components/profiles/ProfileSwitcher.tsx");
  assert.match(switcher, /htmlFor="profile-switcher"/);
  assert.match(switcher, /id="profile-switcher"/);
  assert.match(switcher, /disabled=\{processing\}/);
  assert.match(switcher, /role="alert"/);

  const settings = await source("src/components/profiles/ProfileSettings.tsx");
  assert.match(settings, /window\.confirm/);
  assert.match(settings, /profile\.id === activeProfileId/);
  assert.match(settings, /keine Altersprüfung, Jugendschutzfilter oder\s+Kindersicherung/);
});

test("Uploads und Import verwenden profilbezogene Dokumentenschlüssel", async () => {
  const dropzone = await source("src/components/upload/DropZone.tsx");
  assert.match(dropzone, /saveDocument\(id, file, result\.extractedText, profileId\)/);
  assert.match(dropzone, /deleteDocument\(id, profileId\)/);
  assert.match(dropzone, /current\.activeProfileId !== profileId/);

  const persistence = await source("src/lib/persistence.ts");
  assert.match(persistence, /getDocument\(uploadedFile\.id, profileId\)/);
  assert.match(persistence, /profileEntries\.map\(\(\[profileId, data\]\)/);

  const store = await source("src/lib/store.ts");
  assert.match(store, /Object\.hasOwn\(state\.profileData, id\)/);
});

test("Tarifübersicht enthält keine Schein-Buchungsaktion", async () => {
  const overview = await source("src/components/settings/PlanOverview.tsx");
  assert.doesNotMatch(overview, /<button/);
  assert.match(overview, /Pro und Enterprise sind noch nicht konfiguriert/);
  assert.match(overview, /keinen Checkout, keine Zahlung/);
  assert.match(overview, /Extern erforderlich/);
});
