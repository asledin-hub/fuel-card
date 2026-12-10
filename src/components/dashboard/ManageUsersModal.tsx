"use client";

import { useState } from "react";
import { Check, X, UserCheck } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useStore } from "@/components/providers/MockStoreProvider";
import { useSettings } from "@/components/providers/SettingsProvider";

export function ManageUsersModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { users, approveUser, rejectUser } = useStore();
  const { t } = useSettings();
  const [rejectId, setRejectId] = useState<string | null>(null);

  const pending = users.filter((u) => u.status === "invited" && u.role !== "admin");
  const active = users.filter((u) => u.status === "active");

  return (
    <>
      <Modal open={open} onClose={onClose} title={t("manageUsers")} subtitle={t("manageUsersDesc")} wide>
        <div className="space-y-6">
          <div>
            <h3 className="mb-3 text-sm font-semibold text-slate-800 dark:text-slate-100">{t("pendingApprovals")}</h3>
            <div className="overflow-auto rounded-xl border border-slate-200 dark:border-slate-700">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3 font-semibold">{t("fullName")}</th>
                    <th className="px-4 py-3 font-semibold">{t("email")}</th>
                    <th className="px-4 py-3 font-semibold">{t("action")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {pending.map((u) => (
                    <tr key={u.id}>
                      <td className="px-4 py-3 text-slate-800 dark:text-slate-100">{u.name}</td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{u.email}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <button onClick={() => void approveUser(u.id)} className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-900/40">
                            <Check size={14} /> {t("approve")}
                          </button>
                          <button onClick={() => setRejectId(u.id)} className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-900/40">
                            <X size={14} /> {t("reject")}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {pending.length === 0 && (
                    <tr>
                      <td colSpan={3} className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                        <UserCheck size={22} className="mx-auto mb-2 text-slate-300 dark:text-slate-600" />
                        {t("noPendingUsers")}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-semibold text-slate-800 dark:text-slate-100">{t("activeUsers")}</h3>
            <div className="overflow-auto max-h-[45vh] rounded-xl border border-slate-200 dark:border-slate-700">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3 font-semibold">{t("fullName")}</th>
                    <th className="px-4 py-3 font-semibold">{t("email")}</th>
                    <th className="px-4 py-3 font-semibold">{t("role")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {active.map((u) => (
                    <tr key={u.id}>
                      <td className="px-4 py-3 text-slate-800 dark:text-slate-100">{u.name}</td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{u.email}</td>
                      <td className="px-4 py-3 capitalize text-slate-600 dark:text-slate-300">{u.role}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!rejectId}
        onClose={() => setRejectId(null)}
        onConfirm={async () => {
          if (rejectId) await rejectUser(rejectId);
          setRejectId(null);
        }}
        title={t("confirmDeleteTitle")}
        message={t("irreversible")}
        confirmLabel={t("reject")}
        cancelLabel={t("cancel")}
      />
    </>
  );
}
