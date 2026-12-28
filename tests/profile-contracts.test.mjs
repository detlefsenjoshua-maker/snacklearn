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

test("Upload verweigert ungültige Dateien vor Listenaufnahme und räumt alte Ablehnungsmetadaten auf", async () => {
  const dropzone = await source("src/components/upload/DropZone.tsx");
  assert.match(dropzone, /validateUploadFiles\(acceptedFiles\)/);
  assert.match(dropzone, /Upload verweigert/);
  assert.match(dropzone, /role="alert"/);
  assert.match(dropzone, /const filteredFiles = visibleFiles\.filter/);
  assert.match(dropzone, /filteredFiles\.map/);
  assert.match(dropzone, /current\.files\.filter\(isRejectedUploadMetadata\)/);
  assert.doesNotMatch(dropzone, /status: "error",\s+kind:/);
});

test("Persönliche Oberfläche blendet Tarife aus und erklärt den manuellen Workflow", async () => {
  const settings = await source("src/app/einstellungen/page.tsx");
  assert.doesNotMatch(settings, /PlanOverview/);

  const upload = await source("src/app/upload/page.tsx");
  const dropzone = await source("src/components/upload/DropZone.tsx");
  const learning = await source("src/app/lernen/page.tsx");
  const manualForm = await source("src/components/lernen/AddUnitForm.tsx");
  for (const text of [upload, dropzone, learning]) {
    assert.doesNotMatch(text, /KI-Generierung folgt|KI-generierten Lerneinheiten folgen|um welche zu generieren/);
  }
  assert.match(upload, /keine KI-Generierung statt/);
  assert.match(dropzone, /keine KI-Generierung statt/);
  assert.match(learning, /manuell an/);
  assert.match(manualForm, /ohne KI übernommen/);
});
