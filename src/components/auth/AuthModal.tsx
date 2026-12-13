"use client";

import { useState } from "react";
import { KeyRound, LogIn, Mail, UserPlus, Lock, User as UserIcon, ArrowLeft } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useStore } from "@/components/providers/MockStoreProvider";
import { useSettings } from "@/components/providers/SettingsProvider";

export type AuthView = "login" | "register" | "forgot";

export function AuthModal({
  open,
  onClose,
  initialView = "login",
}: {
  open: boolean;
  onClose: () => void;
  initialView?: AuthView;
}) {
  // Unmount the form while closed so it always reopens with fresh fields.
  if (!open) return null;
  return <AuthModalContent onClose={onClose} initialView={initialView} />;
}

function AuthModalContent({ onClose, initialView }: { onClose: () => void; initialView: AuthView }) {
  const { login, register, forgotPassword, users } = useStore();
  const { t } = useSettings();
  const [view, setView] = useState<AuthView>(initialView);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // login
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // register
  const [name, setName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirm, setRegConfirm] = useState("");

  // forgot
  const [forgotEmail, setForgotEmail] = useState("");

  const demoAccounts = users.filter((u) => u.status === "active" && u.password);

  const switchView = (v: AuthView) => {
    setView(v);
    setError(null);
    setNotice(null);
    setLoginEmail("");
    setLoginPassword("");
    setName("");
    setRegEmail("");
    setRegPassword("");
    setRegConfirm("");
    setForgotEmail("");
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!loginEmail || !loginPassword) return setError("err_email_password_required");
    const res = await login(loginEmail, loginPassword);
    if (!res.ok) return setError(res.error);
    onClose();
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name || !regEmail || !regPassword || !regConfirm) return setError("err_all_fields_required");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regEmail)) return setError("err_invalid_email");
    if (regPassword.length < 6) return setError("err_password_min");
    if (regPassword !== regConfirm) return setError("err_password_mismatch");
    const res = await register({ name, email: regEmail, password: regPassword });
    if (!res.ok) return setError(res.error);
    // New org signup signs in immediately; invited-user registration activates and signs in.
    if (res.message === "msg_account_activated" || !res.message) {
      onClose();
      return;
    }
    switchView("login");
    setNotice(res.message);
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!forgotEmail) return setError("err_email_required");
    const res = await forgotPassword(forgotEmail);
    if (!res.ok) return setError(res.error);
    setNotice("msg_reset_sent");
  };

  const fillDemo = (email: string, password: string) => {
    setLoginEmail(email);
    setLoginPassword(password);
    setError(null);
    setNotice("msg_demo_filled");
  };

  const title = view === "login" ? t("welcomeBack") : view === "register" ? t("createAccount") : t("resetPassword");
  const subtitle =
    view === "login"
      ? t("signInDesc")
      : view === "register"
      ? t("registerDesc")
      : t("resetPasswordDesc");

  return (
    <Modal open onClose={onClose} title={title} subtitle={subtitle}>
      {error && <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">{t(error)}</div>}
      {notice && <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">{t(notice)}</div>}

      {view === "login" && (
        <form onSubmit={handleLogin} className="space-y-4">
          <Input label={t("email")} type="email" name="email" placeholder="you@company.com" value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} icon={<Mail size={16} />} />
          <Input label={t("password")} type="password" name="password" placeholder="••••••••" value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)} icon={<Lock size={16} />} />
          <div className="flex items-center justify-end">
            <button type="button" onClick={() => switchView("forgot")} className="text-sm font-medium text-teal-700 hover:text-teal-800 dark:text-teal-400 dark:hover:text-teal-300">
              {t("forgotPassword")}
            </button>
          </div>
          <Button type="submit" className="w-full">
            <LogIn size={16} /> {t("signIn")}
          </Button>



          {demoAccounts.length > 0 && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/50">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-800 dark:text-slate-100">{t("demoLogin")}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t("demoLoginDesc")}</p>
              </div>
              <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">{t("demoPhase")}</span>
            </div>
            <div className="space-y-2">
              {demoAccounts.map((u) => (
                <div key={u.id} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">{u.name} <span className="font-normal text-slate-400 dark:text-slate-500">({u.role})</span></p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">{u.email} / {u.password}</p>
                  </div>
                  <button type="button" onClick={() => fillDemo(u.email, u.password || "")} className="shrink-0 rounded-lg bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-700 hover:bg-teal-100 dark:bg-teal-950/40 dark:text-teal-300 dark:hover:bg-teal-900/40">
                    {t("useDemo")}
                  </button>
                </div>
              ))}
            </div>
          </div>
          )}

          <p className="text-center text-sm text-slate-500 dark:text-slate-400">
            {t("noAccount")}{" "}
            <button type="button" onClick={() => switchView("register")} className="font-medium text-teal-700 hover:text-teal-800 dark:text-teal-400 dark:hover:text-teal-300">{t("register")}</button>
          </p>
        </form>
      )}

      {view === "register" && (
        <form onSubmit={handleRegister} className="space-y-4">
          <Input label={t("fullName")} name="name" placeholder={t("fullName")} value={name} onChange={(e) => setName(e.target.value)} icon={<UserIcon size={16} />} />
          <Input label={t("email")} type="email" name="regEmail" placeholder="you@company.com" value={regEmail} onChange={(e) => setRegEmail(e.target.value)} icon={<Mail size={16} />} />
          <Input label={t("password")} type="password" name="regPassword" placeholder="••••••••" value={regPassword} onChange={(e) => setRegPassword(e.target.value)} icon={<Lock size={16} />} />
          <Input label={t("confirmPassword")} type="password" name="regConfirm" placeholder="••••••••" value={regConfirm} onChange={(e) => setRegConfirm(e.target.value)} icon={<KeyRound size={16} />} />
          <p className="text-xs text-slate-500 dark:text-slate-400">{t("registerDesc")}</p>
          <Button type="submit" className="w-full">
            <UserPlus size={16} /> {t("register")}
          </Button>



          <p className="text-center text-sm text-slate-500 dark:text-slate-400">
            {t("haveAccount")}{" "}
            <button type="button" onClick={() => switchView("login")} className="font-medium text-teal-700 hover:text-teal-800 dark:text-teal-400 dark:hover:text-teal-300">{t("signIn")}</button>
          </p>
        </form>
      )}

      {view === "forgot" && (
        <form onSubmit={handleForgot} className="space-y-4">
          <Input label={t("email")} type="email" name="forgotEmail" placeholder="you@company.com" value={forgotEmail} onChange={(e) => setForgotEmail(e.target.value)} icon={<Mail size={16} />} />
          <Button type="submit" className="w-full">
            <Mail size={16} /> {t("sendResetLink")}
          </Button>
          <button type="button" onClick={() => switchView("login")} className="inline-flex items-center gap-2 text-sm font-medium text-teal-700 hover:text-teal-800 dark:text-teal-400 dark:hover:text-teal-300">
            <ArrowLeft size={14} /> {t("backToSignIn")}
          </button>
        </form>
      )}
    </Modal>
  );
}
