import { DropZone } from "@/components/upload/DropZone";

export default function UploadPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Material hochladen</h1>
        <p className="mt-1 text-zinc-500">
          Ziehe deine Unterlagen per Drag &amp; Drop herein. PDF-, PPTX-, DOCX-, Text-
          und Bilddateien werden lokal verarbeitet. Lerneinheiten legst du
          anschließend manuell unter „Lernen“ an; es findet keine KI-Generierung statt.
        </p>
      </div>
      <DropZone />
    </div>
  );
}
