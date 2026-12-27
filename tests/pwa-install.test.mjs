import assert from "node:assert/strict";
import test from "node:test";
import { isMacSafari } from "../src/lib/pwa-install.ts";

const macSafari = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15";

test("macOS-Safari-Hinweis berücksichtigt Browser und Standalone-Modus", () => {
  assert.equal(isMacSafari(macSafari, false), true);
  assert.equal(isMacSafari(macSafari, true), false);
  assert.equal(isMacSafari(macSafari.replace("Version/17.0", "Chrome/131.0.0.0"), false), false);
  assert.equal(isMacSafari(macSafari.replace("Macintosh; Intel", "iPhone; CPU iPhone OS 17_0 like"), false), false);
});
