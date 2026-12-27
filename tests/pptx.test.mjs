import assert from "node:assert/strict";
import { File } from "node:buffer";
import test from "node:test";
import JSZip from "jszip";
import {
  decodeXmlEntities,
  extractPptxText,
  parseSlideXml,
} from "../src/lib/documents/pptx.ts";

function slideXml(text) {
  return `<?xml version="1.0" encoding="UTF-8"?><p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:cSld><p:spTree><p:sp><p:txBody><a:p><a:r><a:t>${text}</a:t></a:r></a:p></p:txBody></p:sp></p:spTree></p:cSld></p:sld>`;
}

test("dekodiert Standard- und numerische XML-Entities", () => {
  assert.equal(decodeXmlEntities("Hallo &amp; &#65; &#x42;"), "Hallo & A B");
  assert.equal(parseSlideXml(slideXml("Hallo &amp; &#65;")), "Hallo & A");
  assert.equal(parseSlideXml(slideXml("12.")), "12.");
});

test("liest PPTX-Folien in numerischer Reihenfolge", async () => {
  const zip = new JSZip();
  zip.file("ppt/slides/slide2.xml", slideXml("Zweite Folie"));
  zip.file("ppt/slides/slide1.xml", slideXml("Erste Folie"));
  zip.file("ppt/slides/_rels/slide1.xml.rels", "<Relationships />");
  const data = await zip.generateAsync({ type: "uint8array" });
  const file = new File([data], "test.pptx", {
    type: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  });

  const result = await extractPptxText(file);
  assert.equal(result.pageCount, 2);
  assert.ok(result.extractedText.includes("Folie 1\nErste Folie"));
  assert.ok(result.extractedText.includes("Folie 2\nZweite Folie"));
  assert.ok(result.extractedText.indexOf("Erste Folie") < result.extractedText.indexOf("Zweite Folie"));
});

test("weist eine PPTX ohne Folien zurück", async () => {
  const zip = new JSZip();
  zip.file("docProps/app.xml", "<Properties />");
  const data = await zip.generateAsync({ type: "uint8array" });
  const file = new File([data], "leer.pptx", {
    type: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  });

  await assert.rejects(() => extractPptxText(file), /keine Folien/);
});
