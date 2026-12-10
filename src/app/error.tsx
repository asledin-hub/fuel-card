"use client";

import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useSettings } from "@/components/providers/SettingsProvider";

export default function Error({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const { t } = useSettings();

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-300">
        <AlertTriangle size={26} />
      </div>
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
        {t("errorTitle")}
      </h1>
      <p className="max-w-md text-sm text-slate-500 dark:text-slate-400">
        {t("errorDesc")}
      </p>
      <Button onClick={() => retry()}>{t("tryAgain")}</Button>
    </div>
  );
}
