import assert from "node:assert/strict";
import { File } from "node:buffer";
import test from "node:test";
import JSZip from "jszip";
import { extractDocxText, parseDocumentXml } from "../src/lib/documents/docx.ts";

const documentXml = `<?xml version="1.0" encoding="UTF-8"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>
  <w:p><w:r><w:t>Erster &amp; &#65;</w:t></w:r></w:p>
  <w:p><w:r><w:t>Zweite</w:t><w:br/><w:t>Zeile</w:t></w:r></w:p>
  <w:tbl><w:tr><w:tc><w:p><w:r><w:t>Tabellenzelle</w:t></w:r></w:p></w:tc></w:tr></w:tbl>
</w:body></w:document>`;

test("DOCX-XML erhält Absätze, Umbrüche, Tabellen und Entities", () => {
  assert.equal(
    parseDocumentXml(documentXml),
    "Erster & A\nZweite\nZeile\nTabellenzelle"
  );
});

test("DOCX erhält zusammengehörende Runs und numerische Satzzeichen", () => {
  const xml = `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>12.</w:t></w:r><w:r><w:t>355</w:t></w:r><w:r><w:t>.</w:t></w:r><w:r><w:t>885,70</w:t></w:r></w:p><w:p><w:r><w:t xml:space="preserve">The </w:t></w:r><w:r><w:t>International</w:t></w:r></w:p></w:body></w:document>`;
  assert.equal(parseDocumentXml(xml), "12.355.885,70\nThe International");
});

test("DOCX-Extraktion liest das Hauptdokument aus dem ZIP", async () => {
  const zip = new JSZip();
  zip.file("word/document.xml", documentXml);
  const data = await zip.generateAsync({ type: "uint8array" });
  const file = new File([data], "test.docx", {
    type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  });
  const result = await extractDocxText(file);
  assert.ok(result.extractedText.includes("Erster & A"));
  assert.ok(result.extractedText.includes("Tabellenzelle"));
});

test("DOCX ohne Hauptdokument oder Text wird abgelehnt", async () => {
  const missing = new JSZip();
  missing.file("docProps/app.xml", "<Properties />");
  const missingFile = new File([await missing.generateAsync({ type: "uint8array" })], "leer.docx");
  await assert.rejects(() => extractDocxText(missingFile), /Hauptdokument/);

  const empty = new JSZip();
  empty.file("word/document.xml", "<w:document xmlns:w=\"http://schemas.openxmlformats.org/wordprocessingml/2006/main\"><w:body/></w:document>");
  const emptyFile = new File([await empty.generateAsync({ type: "uint8array" })], "leer.docx");
  await assert.rejects(() => extractDocxText(emptyFile), /keinen extrahierbaren Text/);
});
