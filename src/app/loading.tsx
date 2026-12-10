"use client";

import { Loader2 } from "lucide-react";
import { useSettings } from "@/components/providers/SettingsProvider";

export default function Loading() {
  const { t } = useSettings();

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-slate-500 dark:text-slate-400">
      <Loader2 size={28} className="animate-spin text-teal-700 dark:text-teal-400" />
      <p className="text-sm">{t("loading")}</p>
    </div>
  );
}
