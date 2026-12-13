"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/components/providers/MockStoreProvider";
import { useSettings } from "@/components/providers/SettingsProvider";
import { DashboardHeader } from "./DashboardHeader";
import { FuelCardsGrid } from "./FuelCardsGrid";
import { TransactionSection } from "./TransactionSection";
import { BuyFuelModal } from "./BuyFuelModal";
import { CardAssignModal } from "./CardAssignModal";
import { ManageCardsModal } from "./ManageCardsModal";
import { ManageFleetModal } from "./ManageFleetModal";
import { ManageUsersModal } from "./ManageUsersModal";
import { FuelPriceModal } from "./FuelPriceModal";
import { ProfileSettingsModal } from "./ProfileSettingsModal";
import { AssignedCardsTableModal } from "./AssignedCardsTableModal";
import { SetupModal } from "./SetupModal";
import { canManageCards } from "@/lib/permissions";

export function DashboardApp() {
  const { session, hydrated, org, cards, drivers, vehicles, fuelPrices } = useStore();
  const { t } = useSettings();
  const router = useRouter();
  const [buyOpen, setBuyOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [assignedListOpen, setAssignedListOpen] = useState(false);
  const [manageCardsOpen, setManageCardsOpen] = useState(false);
  const [manageFleetOpen, setManageFleetOpen] = useState(false);
  const [manageUsersOpen, setManageUsersOpen] = useState(false);
  const [fuelPriceOpen, setFuelPriceOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  useEffect(() => {
    if (hydrated && !session) router.replace("/login");
  }, [hydrated, session, router]);

  if (!hydrated || !session) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50 text-slate-500 dark:bg-slate-950 dark:text-slate-400">
        <div className="h-3 w-56 animate-pulse rounded-full bg-slate-200 dark:bg-slate-800" />
        <div className="h-3 w-40 animate-pulse rounded-full bg-slate-200 dark:bg-slate-800" />
        <span className="sr-only">{t("loading")}</span>
      </div>
    );
  }

  const isAdmin = canManageCards(session.user.role);
  const setupNeeded = isAdmin && !org?.isDemo && (cards.length === 0 || drivers.length === 0 || vehicles.length === 0 || fuelPrices.length === 0);

  return (
    <div className="min-h-screen bg-slate-100/70 dark:bg-slate-950 print:bg-white">
      <div className="print:hidden">
        <DashboardHeader
          onBuyFuel={() => setBuyOpen(true)}
          onOpenAssign={() => setAssignOpen(true)}
          onOpenAssignedList={() => setAssignedListOpen(true)}
          onOpenManageCards={() => setManageCardsOpen(true)}
          onOpenManageFleet={() => setManageFleetOpen(true)}
          onOpenManageUsers={() => setManageUsersOpen(true)}
          onOpenFuelPrice={() => setFuelPriceOpen(true)}
          onOpenProfile={() => setProfileOpen(true)}
        />
      </div>

      <main className="mx-auto flex max-w-[1600px] flex-col gap-6 px-4 py-6 lg:px-6">
        {org?.isDemo ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200 print:hidden">
            Demo workspace — read-only. Changes are blocked.
          </div>
        ) : org?.subscriptionStatus === "TRIALING" && org.trialEndsAt ? (
          <div className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900 dark:border-sky-900/60 dark:bg-sky-950/30 dark:text-sky-200 print:hidden">
            Free trial ends {new Date(org.trialEndsAt).toLocaleDateString()}. After the trial, the workspace becomes read-only until activated.
          </div>
        ) : org && org.subscriptionStatus !== "ACTIVE" ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200 print:hidden">
            Workspace is read-only ({org.subscriptionStatus.toLowerCase()}). Contact support to reactivate.
          </div>
        ) : null}
        <div className="print:hidden">
          <div className="mb-1 flex items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              {isAdmin ? t("adminDashboard") : t("dashboard")}
            </h1>
            <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide ${isAdmin ? "bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-300" : "bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300"}`}>
              {session.user.role}
            </span>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {isAdmin ? t("adminDashboardDesc") : t("userDashboardDesc")}
          </p>
        </div>

        <div className="print:hidden">
          <FuelCardsGrid />
        </div>

        <TransactionSection globalSearch="" />
      </main>

      <BuyFuelModal open={buyOpen} onClose={() => setBuyOpen(false)} />
      <CardAssignModal open={assignOpen} onClose={() => setAssignOpen(false)} />
      <AssignedCardsTableModal open={assignedListOpen} onClose={() => setAssignedListOpen(false)} />
      <ManageCardsModal open={manageCardsOpen} onClose={() => setManageCardsOpen(false)} />
      <ManageFleetModal open={manageFleetOpen} onClose={() => setManageFleetOpen(false)} />
      <ManageUsersModal open={manageUsersOpen} onClose={() => setManageUsersOpen(false)} />
      <FuelPriceModal open={fuelPriceOpen} onClose={() => setFuelPriceOpen(false)} />
      <ProfileSettingsModal open={profileOpen} onClose={() => setProfileOpen(false)} />
      <SetupModal open={setupNeeded} />
    </div>
  );
}
