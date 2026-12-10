"use client";

import { useState } from "react";
import { User, Mail, Lock, KeyRound } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useStore } from "@/components/providers/MockStoreProvider";
import { useSettings } from "@/components/providers/SettingsProvider";

export function ProfileSettingsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return <ProfileSettingsForm onClose={onClose} />;
}

function ProfileSettingsForm({ onClose }: { onClose: () => void }) {
  const { session, updateProfile } = useStore();
  const { t } = useSettings();
  const [name, setName] = useState(session?.user.name ?? "");
  const [email, setEmail] = useState(session?.user.email ?? "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setOk(null);
    if (newPassword && newPassword !== confirmPassword) {
      return setError("err_password_mismatch");
    }
    const res = await updateProfile({
      name,
      email,
      currentPassword: currentPassword || undefined,
      newPassword: newPassword || undefined,
    });
    if (!res.ok) return setError(res.error);
    setOk(res.message || "msg_profile_updated");
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
  };

  return (
    <Modal open onClose={onClose} title={t("profileSettings")} subtitle={t("profileSettingsDesc")}>
      {error && <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">{t(error)}</div>}
      {ok && <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">{t(ok)}</div>}

      <form onSubmit={submit} className="space-y-4">
        <Input label={t("fullName")} value={name} onChange={(e) => setName(e.target.value)} icon={<User size={16} />} placeholder={t("fullName")} required />
        <Input label={t("email")} type="email" value={email} onChange={(e) => setEmail(e.target.value)} icon={<Mail size={16} />} placeholder="you@company.com" required />

        <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
          <p className="mb-3 text-sm font-medium text-slate-800 dark:text-slate-100">{t("changePasswordOptional")}</p>
          <div className="space-y-4">
            <Input label={t("currentPassword")} type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} icon={<Lock size={16} />} placeholder="••••••••" />
            <Input label={t("newPassword")} type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} icon={<KeyRound size={16} />} placeholder="••••••••" />
            <Input label={t("confirmNewPassword")} type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} icon={<KeyRound size={16} />} placeholder="••••••••" />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>{t("close")}</Button>
          <Button type="submit">{t("saveChanges")}</Button>
        </div>
      </form>
    </Modal>
  );
}
