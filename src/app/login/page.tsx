"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Fuel, ShieldCheck, BarChart3, CreditCard, ArrowRight } from "lucide-react";
import { AuthModal } from "@/components/auth/AuthModal";
import { useStore } from "@/components/providers/MockStoreProvider";
import { useSettings } from "@/components/providers/SettingsProvider";

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginPageInner />
    </Suspense>
  );
}

function LoginPageInner() {
  const { session, hydrated, loginDemo } = useStore();
  const { t } = useSettings();
  const router = useRouter();
  const searchParams = useSearchParams();
  const oauthError = searchParams.get("error");
  const [open, setOpen] = useState(true);
  const [demoError, setDemoError] = useState<string | null>(null);
  const [demoLoading, setDemoLoading] = useState(false);

  useEffect(() => {
    if (hydrated && session) router.replace("/dashboard");
  }, [hydrated, session, router]);

  const features = [
    { icon: CreditCard, title: t("featureCardTitle"), text: t("featureCardDesc") },
    { icon: BarChart3, title: t("featureReportsTitle"), text: t("featureReportsDesc") },
    { icon: ShieldCheck, title: t("featureAccessTitle"), text: t("featureAccessDesc") },
  ];

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_#ecfeff_0%,_#f8fafc_45%,_#f1f5f9_100%)] dark:bg-[radial-gradient(ellipse_at_top,_#042f2e_0%,_#020617_45%,_#0f172a_100%)]">
      <div className="mx-auto flex min-h-screen max-w-6xl flex-col items-center justify-center gap-10 px-4 py-10 lg:flex-row lg:justify-between lg:px-8">
        <div className="max-w-xl">
          <div className="mb-6 inline-flex items-center gap-3 rounded-2xl border border-white bg-white/80 px-4 py-3 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-700 text-white">
              <Fuel size={24} />
            </div>
            <div>
              <p className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">{t("appName")}</p>
              <p className="text-sm text-slate-500 dark:text-slate-400">{t("appTagline")}</p>
            </div>
          </div>

          <p className="mb-3 inline-flex rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-teal-700 ring-1 ring-teal-100 dark:bg-teal-950/40 dark:text-teal-300 dark:ring-teal-900">
            {t("secureBadge")}
          </p>
          <h1 className="text-4xl font-semibold leading-tight tracking-tight text-slate-900 dark:text-slate-100 sm:text-5xl">
            {t("heroTitle")}
          </h1>
          <p className="mt-5 max-w-lg text-base leading-7 text-slate-600 dark:text-slate-300">
            {t("heroDesc")}
          </p>
          {oauthError ? (
            <div className="mt-5 max-w-lg rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
              {t(oauthError)}
            </div>
          ) : null}

          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {features.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-2xl border border-white bg-white/70 p-4 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/70">
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-950/50 dark:text-teal-300">
                  <Icon size={20} />
                </div>
                <p className="font-medium text-slate-900 dark:text-slate-100">{title}</p>
                <p className="mt-1 text-sm leading-6 text-slate-500 dark:text-slate-400">{text}</p>
              </div>
            ))}
          </div>

          <div className="mt-8">
            <button
              onClick={() => setOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-6 py-3 text-sm font-medium text-white shadow-sm hover:bg-teal-800"
            >
              {t("openSignIn")}
            </button>
            <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
              {t("newHere")}
            </p>
          </div>
        </div>

        <div className="w-full max-w-md rounded-3xl border border-white/80 bg-white/70 p-6 shadow-xl backdrop-blur dark:border-slate-800 dark:bg-slate-900/70 lg:p-8">
          <div className="space-y-5">
            <div className="rounded-2xl bg-slate-900 p-5 text-white dark:bg-slate-800">
              <p className="text-sm text-slate-300">{t("demoLogin")}</p>
              <p className="mt-2 text-lg font-semibold">{t("loginDemoTitle")}</p>
              <p className="mt-2 text-sm leading-6 text-slate-300">
                {t("loginDemoDesc")}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{t("loginAccessTitle")}</p>
              <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
                {t("loginAccessBody")}
              </p>
              <button onClick={() => setOpen(true)} className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-teal-700 hover:text-teal-800 dark:text-teal-400 dark:hover:text-teal-300">
                {t("continueSignIn")}
                <ArrowRight size={15} className="rtl:rotate-180" aria-hidden="true" />
              </button>
            </div>

            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 dark:border-amber-900/60 dark:bg-amber-950/20">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">Explore the demo</p>
              <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                See the dashboard with sample data. The demo workspace is read-only and can be reset.
              </p>
              {demoError ? <p className="mt-2 text-sm text-rose-700 dark:text-rose-300">{t(demoError)}</p> : null}
              <button
                onClick={async () => {
                  setDemoError(null);
                  setDemoLoading(true);
                  const res = await loginDemo();
                  setDemoLoading(false);
                  if (!res.ok) {
                    setDemoError(res.error);
                    return;
                  }
                  router.replace("/dashboard");
                }}
                disabled={demoLoading}
                className="mt-4 inline-flex items-center gap-2 rounded-xl border border-amber-300 bg-white px-4 py-2 text-sm font-medium text-amber-900 hover:bg-amber-100 disabled:opacity-60 dark:border-amber-800 dark:bg-slate-900 dark:text-amber-200 dark:hover:bg-slate-800"
              >
                {demoLoading ? "Opening..." : "Explore demo"}
                <ArrowRight size={15} className="rtl:rotate-180" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <AuthModal open={open} onClose={() => setOpen(false)} initialView="login" />
    </div>
  );
}
