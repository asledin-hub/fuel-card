"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useStore } from "@/components/providers/MockStoreProvider";
import { useSettings } from "@/components/providers/SettingsProvider";

export default function Home() {
  const { session, hydrated } = useStore();
  const { t } = useSettings();
  const router = useRouter();

  useEffect(() => {
    if (!hydrated) return;
    router.replace(session ? "/dashboard" : "/login");
  }, [hydrated, session, router]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50 text-slate-500 dark:bg-slate-950 dark:text-slate-400">
      <Loader2 size={26} className="animate-spin text-teal-700 dark:text-teal-400" />
      <p className="text-sm">{t("loading")}</p>
    </div>
  );
}
