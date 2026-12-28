import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import test from "node:test";

const path = new URL("../start-macos.command", import.meta.url);

test("macOS-Starter ist ausführbar, baut die App und bleibt auf Loopback", () => {
  const source = readFileSync(path, "utf8");
  assert.ok(statSync(path).mode & 0o111);
  assert.match(source, /^#!\/bin\/zsh/);
  assert.match(source, /npm run build/);
  assert.match(source, /127\.0\.0\.1/);
  assert.match(source, /open -a Safari/);
  assert.match(source, /trap cleanup EXIT/);
  assert.match(source, /SNACKLEARN_LOCAL_AI=true node/);
  assert.doesNotMatch(source, /MISTRAL_API_KEY|SNACKLEARN_AI_MOCK/);
  assert.doesNotMatch(source, /0\.0\.0\.0|ngrok|cloudflared|vercel|netlify/);
});
