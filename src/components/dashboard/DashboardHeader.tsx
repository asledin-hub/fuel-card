"use client";

import { useEffect, useRef, useState } from "react";
import { Fuel, CalendarClock, Plus, LogOut, Shield, Wallet, Users, Settings, UserPlus, ClipboardList, ChevronDown, Moon, Sun, UserCheck } from "lucide-react";
import { useStore } from "@/components/providers/MockStoreProvider";
import { useSettings } from "@/components/providers/SettingsProvider";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { canManageCards } from "@/lib/permissions";
import { formatDate, formatTime } from "@/lib/format";

export function DashboardHeader({
  onBuyFuel,
  onOpenAssign,
  onOpenAssignedList,
  onOpenManageCards,
  onOpenManageFleet,
  onOpenManageUsers,
  onOpenFuelPrice,
  onOpenProfile,
}: {
  onBuyFuel: () => void;
  onOpenAssign: () => void;
  onOpenAssignedList: () => void;
  onOpenManageCards: () => void;
  onOpenManageFleet: () => void;
  onOpenManageUsers: () => void;
  onOpenFuelPrice: () => void;
  onOpenProfile: () => void;
}) {
  const { session, logout } = useStore();
  const { theme, toggleTheme, t } = useSettings();
  const [now, setNow] = useState(new Date());
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [adminMenuOpen, setAdminMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const adminMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!userMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setUserMenuOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [userMenuOpen]);

  useEffect(() => {
    if (!adminMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (adminMenuRef.current && !adminMenuRef.current.contains(e.target as Node)) setAdminMenuOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [adminMenuOpen]);

  useEffect(() => {
    const tmr = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(tmr);
  }, []);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
      <div className="mx-auto max-w-[1600px] px-4 py-3 lg:px-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white shadow-sm">
              <Fuel size={20} />
            </div>
            <div className="min-w-0">
              <p className="text-base font-semibold tracking-tight text-slate-900 dark:text-slate-100 sm:text-lg">{t("appName")}</p>
              <p className="hidden text-xs text-slate-500 dark:text-slate-400 sm:block">{t("appTagline")}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <button
              onClick={toggleTheme}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              title={theme === "dark" ? t("lightMode") : t("darkMode")}
              aria-label="Toggle theme"
            >
              {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            <div className="relative shrink-0" ref={menuRef}>
              <button
                onClick={() => setUserMenuOpen((v) => !v)}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-2 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800 sm:px-3"
                title="User menu"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-100 text-sm font-semibold text-teal-800 dark:bg-teal-900/50 dark:text-teal-300">
                  {(session?.user.name || "U").slice(0, 1).toUpperCase()}
                </div>
                <div className="hidden min-w-0 text-left sm:block">
                  <p className="max-w-[140px] truncate text-sm font-medium text-slate-800 dark:text-slate-100">{session?.user.name}</p>
                  <p className="text-[11px] capitalize text-slate-500 dark:text-slate-400">{session?.user.role}</p>
                </div>
                <ChevronDown size={15} className="text-slate-400" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 top-full z-20 mt-2 w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg dark:border-slate-700 dark:bg-slate-900">
                  <div className="border-b border-slate-100 px-3 py-2 dark:border-slate-800 sm:hidden">
                    <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">{session?.user.name}</p>
                    <p className="text-xs capitalize text-slate-500 dark:text-slate-400">{session?.user.role}</p>
                  </div>
                  <button
                    onClick={() => { setUserMenuOpen(false); onOpenProfile(); }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Settings size={15} className="text-slate-500" /> {t("settings")}
                  </button>
                  <button
                    onClick={() => { setUserMenuOpen(false); logout(); }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                  >
                    <LogOut size={15} /> {t("exit")}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="mt-3 flex flex-col gap-3 border-t border-slate-100 pt-3 dark:border-slate-800 lg:flex-row lg:items-center lg:justify-center">
          <div className="flex flex-wrap items-center gap-2 lg:contents">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                <CalendarClock size={15} className="text-teal-700 dark:text-teal-400" />
                <span className="whitespace-nowrap">{formatDate(now)}</span>
                <span className="text-slate-300 dark:text-slate-600">|</span>
                <span className="whitespace-nowrap font-medium text-slate-800 dark:text-slate-100 tabular-nums">{formatTime(now)}</span>
              </div>
              <button onClick={onOpenAssign} className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800">
                <UserPlus size={16} className="text-slate-500 dark:text-slate-400" />
                <span className="lg:hidden">{t("assignCard")}</span>
                <span className="hidden lg:inline">{t("assignCard")}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button onClick={onOpenAssignedList} className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800">
                <ClipboardList size={16} className="text-slate-500 dark:text-slate-400" />
                <span className="lg:hidden">{t("cardList")}</span>
                <span className="hidden lg:inline">{t("assignCardList")}</span>
              </button>

              {canManageCards(session?.user.role ?? "user") && (
                <div className="relative" ref={adminMenuRef}>
                  <button
                    onClick={() => setAdminMenuOpen((v) => !v)}
                    className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Shield size={16} className="text-slate-500 dark:text-slate-400" />
                    <span>{t("manage")}</span>
                    <ChevronDown size={14} className={`text-slate-400 transition ${adminMenuOpen ? "rotate-180" : ""}`} />
                  </button>

                  {adminMenuOpen && (
                    <div className="absolute left-0 top-full z-20 mt-2 w-52 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg dark:border-slate-700 dark:bg-slate-900 lg:left-auto lg:right-0">
                      <button onClick={() => { setAdminMenuOpen(false); onOpenManageUsers(); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800">
                        <UserCheck size={15} className="text-slate-500 dark:text-slate-400" /> {t("manageUsers")}
                      </button>
                      <button onClick={() => { setAdminMenuOpen(false); onOpenManageCards(); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800">
                        <Wallet size={15} className="text-slate-500 dark:text-slate-400" /> {t("manageCards")}
                      </button>
                      <button onClick={() => { setAdminMenuOpen(false); onOpenManageFleet(); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800">
                        <Users size={15} className="text-slate-500 dark:text-slate-400" /> {t("driversCars")}
                      </button>
                      <button onClick={() => { setAdminMenuOpen(false); onOpenFuelPrice(); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800">
                        <Shield size={15} className="text-slate-500 dark:text-slate-400" /> {t("fuelPrice")}
                      </button>
                    </div>
                  )}
                </div>
              )}

              <button onClick={onBuyFuel} className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 text-sm font-medium text-white shadow-sm hover:bg-teal-800 lg:flex-none">
                <Plus size={16} /> {t("buyFuel")}
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
