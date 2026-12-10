"use client";

import Link from "next/link";
import { Fuel, SearchX } from "lucide-react";
import { useSettings } from "@/components/providers/SettingsProvider";

export default function NotFound() {
  const { t } = useSettings();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-slate-50 px-4 text-center dark:bg-slate-950">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-700 text-white shadow-sm">
        <Fuel size={26} />
      </div>
      <div className="flex items-center gap-2 text-slate-400 dark:text-slate-500">
        <SearchX size={18} />
        <span className="text-xs font-semibold uppercase tracking-widest">404</span>
      </div>
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
        {t("notFoundTitle")}
      </h1>
      <p className="max-w-md text-sm text-slate-500 dark:text-slate-400">
        {t("notFoundDesc")}
      </p>
      <Link
        href="/"
        className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-teal-800"
      >
        {t("backHome")}
      </Link>
    </div>
  );
}
