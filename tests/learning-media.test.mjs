import assert from "node:assert/strict";
import test from "node:test";
import {
  breakEvenChart,
  chunkNarrationText,
  getNarrationText,
  inferDiagramKind,
  lineYAtX,
  selectGermanVoice,
} from "../src/lib/learning-media.ts";

const unit = {
  title: "Bedarfsermittlung",
  description: "Material planen",
  content: "Der Materialbedarf wird vor der Bestellung ermittelt.",
};

test("erkennt Lernschemata und respektiert eine explizite Auswahl", () => {
  assert.equal(inferDiagramKind(unit), "material-flow");
  assert.equal(inferDiagramKind({ ...unit, title: "Break-evenanalyse", content: "Fixkosten und Erlöse" }), "break-even");
  assert.equal(inferDiagramKind({ ...unit, title: "Marketing-Mix", content: "Price und Promotion" }), "marketing-mix");
  assert.equal(inferDiagramKind({ ...unit, title: "Active Recall", description: "Wissen abrufen", content: "Wiederholen" }), "learning-loop");
  assert.equal(inferDiagramKind({ ...unit, diagram: "marketing-mix" }), "marketing-mix");
});

test("erzeugt Vorlesetext und chunked ihn ohne Textverlust", () => {
  const narration = getNarrationText({
    title: "  Bedarfsermittlung ",
    description: "Grundlagen\nund Ziele",
    content: "Material planen. ",
  });
  assert.equal(narration, "Bedarfsermittlung. Grundlagen und Ziele. Material planen.");

  const longText = "Die Bedarfsermittlung plant den Materialbedarf. ".repeat(30);
  const chunks = chunkNarrationText(longText, 120);
  assert.ok(chunks.length > 1);
  assert.ok(chunks.every((chunk) => chunk.length <= 120));
  assert.equal(chunks.join(" "), longText.replace(/\s+/g, " ").trim());
  assert.deepEqual(chunkNarrationText("  \n "), []);
  assert.throws(() => chunkNarrationText("Text", 20), /mindestens 80/);
});

test("bevorzugt lokale deutsche Stimmen ohne die Eingabeliste zu verändern", () => {
  const voices = [
    { name: "Remote Deutsch", lang: "de-DE", localService: false, default: true },
    { name: "Lokal Deutsch", lang: "de-AT", localService: true, default: false },
    { name: "English", lang: "en-US", localService: true, default: true },
  ];
  const original = structuredClone(voices);
  assert.equal(selectGermanVoice(voices)?.name, "Lokal Deutsch");
  assert.deepEqual(voices, original);
  assert.equal(selectGermanVoice([voices[2]]), undefined);
});

test("markiert den tatsächlichen Schnittpunkt der Break-even-Linien", () => {
  const { revenue, totalCost, point } = breakEvenChart;
  assert.ok(Math.abs(lineYAtX(revenue, point.x) - point.y) < 1e-9);
  assert.ok(Math.abs(lineYAtX(totalCost, point.x) - point.y) < 1e-9);
  assert.ok(lineYAtX(revenue, point.x - 100) > lineYAtX(totalCost, point.x - 100));
  assert.ok(lineYAtX(revenue, point.x + 100) < lineYAtX(totalCost, point.x + 100));
});
