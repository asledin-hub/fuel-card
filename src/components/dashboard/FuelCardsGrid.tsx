"use client";

import { CreditCard, Building2 } from "lucide-react";
import { useStore } from "@/components/providers/MockStoreProvider";
import { useSettings } from "@/components/providers/SettingsProvider";
import { formatCurrency } from "@/lib/format";

export function FuelCardsGrid() {
  const { cards } = useStore();
  const { t } = useSettings();

  return (
    <section>
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {t("fuelCards")}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {t("fuelCardsDesc")}
          </p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          {cards.length} {t("fuelCards")}
        </span>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <div
            key={card.id}
            className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900"
          >
            <div
              className="absolute inset-x-0 top-0 h-1.5"
              style={{ backgroundColor: card.colorCode }}
            />
            <div className="flex items-start justify-between gap-3">
              <div
                className="flex h-10 w-10 items-center justify-center rounded-xl"
                style={{
                  backgroundColor: `${card.colorCode}1A`,
                  color: card.colorCode,
                }}
              >
                <CreditCard size={20} />
              </div>
              <span
                className="rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide"
                style={{
                  backgroundColor: `${card.colorCode}14`,
                  color: card.colorCode,
                }}
              >
                {card.status === "active"
                  ? t("statusActive")
                  : t("statusInactive")}
              </span>
            </div>
            <div className="mt-4 space-y-2.5">
              <div className="flex items-end justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400 dark:text-slate-500">
                    {t("cardNumber")}
                  </p>
                  <p className="mt-0.5 truncate font-semibold tracking-wide text-slate-900 dark:text-slate-100">
                    {card.cardNumber}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400 dark:text-slate-500">
                    {t("currentBalance")}
                  </p>
                  <p className="mt-0.5 text-2xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-slate-100">
                    {formatCurrency(card.balance, card.currency)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                <Building2 size={15} className="shrink-0 text-slate-400" />
                <span className="truncate">{card.supplierCompany}</span>
              </div>
            </div>
            <div
              className="pointer-events-none absolute -right-6 -bottom-6 h-24 w-24 rounded-full opacity-10"
              style={{ backgroundColor: card.colorCode }}
            />
          </div>
        ))}
        {cards.length === 0 && (
          <div className="col-span-full rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
            {t("noCardsYet")}
          </div>
        )}
      </div>
    </section>
  );
}
