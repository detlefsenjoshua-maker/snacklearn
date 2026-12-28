import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("Aktuelle Zeit wird abonniert, sekündlich aktualisiert und aufgeräumt", async () => {
  const source = await readFile(new URL("../src/lib/use-now.ts", import.meta.url), "utf8");
  assert.match(source, /NOW_REFRESH_MS = 1000/);
  assert.match(source, /function subscribe\(onStoreChange: \(\) => void\)/);
  assert.match(source, /window\.setInterval/);
  assert.match(source, /onStoreChange\(\)/);
  assert.match(source, /window\.clearInterval/);
  assert.match(source, /function getServerSnapshot\(\): null/);
});
