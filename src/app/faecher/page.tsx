"use client";

import { useAppStore } from "@/lib/store";
import { SubjectCard } from "@/components/faecher/SubjectCard";
import { AddSubjectForm } from "@/components/faecher/AddSubjectForm";
import { CourseImport } from "@/components/faecher/CourseImport";
import { CourseExport } from "@/components/faecher/CourseExport";
import { CourseGenerator } from "@/components/faecher/CourseGenerator";

export default function FaecherPage() {
  const subjects = useAppStore((s) => s.subjects);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Deine BWL-Fächer</h1>
        <p className="mt-1 text-zinc-500">
          Verfolge deinen Fortschritt pro Fach auf einer Skala von 1 bis 10 in
          0,5er-Schritten – transparent und Schritt für Schritt.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {subjects.map((subject) => (
          <SubjectCard key={subject.id} subject={subject} />
        ))}
        <AddSubjectForm />
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <CourseExport />
        <CourseImport />
      </div>
      <CourseGenerator />
    </div>
  );
}
