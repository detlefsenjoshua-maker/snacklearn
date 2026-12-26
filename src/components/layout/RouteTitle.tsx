"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const pageTitles: Record<string, string> = {
  "/": "Dashboard",
  "/faecher": "Fächer",
  "/lernen": "Lernen",
  "/kalender": "Kalender",
  "/upload": "Material hochladen",
  "/einstellungen": "Einstellungen",
  "/login": "Anmelden",
};

export function RouteTitle() {
  const pathname = usePathname();

  useEffect(() => {
    document.title = `${pageTitles[pathname] ?? "Snacklearn"} | Snacklearn`;
  }, [pathname]);

  return null;
}
