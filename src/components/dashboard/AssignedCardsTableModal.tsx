"use client";

import { useState } from "react";
import { ClipboardList, Trash2 } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useStore } from "@/components/providers/MockStoreProvider";
import { useSettings } from "@/components/providers/SettingsProvider";
import { formatDateTime } from "@/lib/format";

export function AssignedCardsTableModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { assignments, deleteAssignment, session } = useStore();
  const { t } = useSettings();
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const isAdmin = session?.user.role === "admin";

  return (
    <>
      <Modal open={open} onClose={onClose} title={t("assignedCards")} subtitle={t("assignedCardsDesc")} wide>
        <div className="max-h-[65vh] overflow-auto rounded-xl border border-slate-200 dark:border-slate-700">
          <table className="min-w-full text-left text-sm">
            <thead className="sticky top-0 bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-800 dark:text-slate-400">
              <tr>
                {[t("cardNumber"), t("driverName"), t("carName"), t("plateNumber"), t("assignedDateTime"), t("assignedBy"), ...(isAdmin ? [t("action")] : [])].map((h) => (
                  <th key={h} className="whitespace-nowrap border-b border-slate-200 px-4 py-3 font-semibold dark:border-slate-700">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {assignments.map((a) => (
                <tr key={a.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
                  <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-900 dark:text-slate-100">{a.cardNumber}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-700 dark:text-slate-200">{a.driverName}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-700 dark:text-slate-200">{a.carName}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-700 dark:text-slate-200">{a.plateNumber}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-700 dark:text-slate-200">{formatDateTime(a.assignedAt)}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-700 dark:text-slate-200">{a.assignedBy}</td>
                  {isAdmin && (
                    <td className="whitespace-nowrap px-4 py-3">
                      <button
                        onClick={() => setDeleteId(a.id)}
                        className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-700 dark:text-slate-400 dark:hover:bg-rose-950/30 dark:hover:text-rose-400"
                        title={t("deleteAssignment")}
                        aria-label={t("deleteAssignment")}
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
              {assignments.length === 0 && (
                <tr>
                  <td colSpan={isAdmin ? 7 : 6} className="px-4 py-12 text-center text-slate-500 dark:text-slate-400">
                    <ClipboardList size={28} className="mx-auto mb-3 text-slate-300 dark:text-slate-600" />
                    {t("noAssignments")}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={() => {
          if (deleteId) deleteAssignment(deleteId);
          setDeleteId(null);
        }}
        title={t("confirmDeleteTitle")}
        message={`${t("confirmDeleteAssignmentMsg")} ${t("irreversible")}`}
        confirmLabel={t("delete")}
        cancelLabel={t("cancel")}
      />
    </>
  );
}
