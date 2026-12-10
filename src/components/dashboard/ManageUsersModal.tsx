"use client";

import { useState } from "react";
import { Check, X, UserCheck, UserPlus, Ban, ShieldCheck } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useStore } from "@/components/providers/MockStoreProvider";
import { useSettings } from "@/components/providers/SettingsProvider";

export function ManageUsersModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { users, session, approveUser, removeUser, inviteUser, disableUser, enableUser } = useStore();
  const { t } = useSettings();
  const [removeId, setRemoveId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const pending = users.filter((u) => u.status === "invited" && u.role !== "admin");
  const active = users.filter((u) => u.status === "active");
  const disabled = users.filter((u) => u.status === "disabled");

  const submitInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setOk(null);
    if (!name.trim() || !email.trim()) return setError("err_name_email_required");
    setSaving(true);
    const res = await inviteUser({ name: name.trim(), email: email.trim() });
    setSaving(false);
    if (!res.ok) return setError(res.error);
    setName("");
    setEmail("");
    setOk("Invitation saved. The user can register with this email.");
  };

  return (
    <>
      <Modal open={open} onClose={onClose} title={t("manageUsers")} subtitle={t("manageUsersDesc")} wide>
        <div className="space-y-6">
          {error && <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">{t(error)}</div>}
          {ok && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">{ok}</div>}

          <form onSubmit={submitInvite} className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/50">
            <p className="mb-3 text-sm font-semibold text-slate-800 dark:text-slate-100">Invite user</p>
            <div className="grid gap-3 md:grid-cols-[1fr_1fr_auto]">
              <Input label={t("fullName")} value={name} onChange={(e) => setName(e.target.value)} placeholder={t("fullName")} />
              <Input label={t("email")} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="user@company.com" />
              <div className="flex items-end">
                <Button type="submit" disabled={saving} className="w-full"><UserPlus size={16} /> Invite</Button>
              </div>
            </div>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">Invited users can register with this email to join this workspace.</p>
          </form>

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
                          <button onClick={() => setRemoveId(u.id)} className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-900/40">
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
                    <th className="px-4 py-3 font-semibold">{t("action")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {active.map((u) => (
                    <tr key={u.id}>
                      <td className="px-4 py-3 text-slate-800 dark:text-slate-100">{u.name}</td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{u.email}</td>
                      <td className="px-4 py-3 capitalize text-slate-600 dark:text-slate-300">{u.role}</td>
                      <td className="px-4 py-3">
                        {u.id !== session?.user.id ? (
                          <button onClick={() => void disableUser(u.id)} className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-700 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-300 dark:hover:bg-amber-900/40">
                            <Ban size={14} /> Disable
                          </button>
                        ) : <span className="text-xs text-slate-400">You</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {disabled.length > 0 && (
            <div>
              <h3 className="mb-3 text-sm font-semibold text-slate-800 dark:text-slate-100">Disabled users</h3>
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
                    {disabled.map((u) => (
                      <tr key={u.id}>
                        <td className="px-4 py-3 text-slate-800 dark:text-slate-100">{u.name}</td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{u.email}</td>
                        <td className="px-4 py-3">
                          <button onClick={() => void enableUser(u.id)} className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-900/40">
                            <ShieldCheck size={14} /> Enable
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </Modal>

      <ConfirmDialog
        open={!!removeId}
        onClose={() => setRemoveId(null)}
        onConfirm={async () => {
          if (removeId) await removeUser(removeId);
          setRemoveId(null);
        }}
        title={t("confirmDeleteTitle")}
        message={t("irreversible")}
        confirmLabel={t("reject")}
        cancelLabel={t("cancel")}
      />
    </>
  );
}
