import { DropZone } from "@/components/upload/DropZone";

export default function UploadPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Material hochladen</h1>
        <p className="mt-1 text-zinc-500">
          Ziehe deine VL- und Übungsfolien per Drag &amp; Drop herein. Daraus
          werden kurze Lerneinheiten mit Quizfragen und Wiederholungskarten
          generiert.
        </p>
      </div>
      <DropZone />
    </div>
  );
}
