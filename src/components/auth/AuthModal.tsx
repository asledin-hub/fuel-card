"use client";

import { useState } from "react";
import { KeyRound, LogIn, Mail, UserPlus, Lock, User as UserIcon, ArrowLeft } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useStore } from "@/components/providers/MockStoreProvider";
import { useSettings } from "@/components/providers/SettingsProvider";

function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
      <path fill="#FBBC5E" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
    </svg>
  );
}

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
  const { login, loginWithGoogle, register, forgotPassword, users } = useStore();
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

  const handleGoogle = async () => {
    setError(null);
    const res = await loginWithGoogle();
    if (!res.ok) return setError(res.error);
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

          <div className="relative py-1">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-200 dark:border-slate-700" /></div>
            <div className="relative flex justify-center"><span className="bg-white px-3 text-xs uppercase tracking-wide text-slate-400 dark:bg-slate-900 dark:text-slate-500">{t("or")}</span></div>
          </div>

          <Button type="button" variant="secondary" className="w-full" onClick={handleGoogle}>
            <GoogleIcon /> {t("signInWithGoogle")}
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

          <div className="relative py-1">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-200 dark:border-slate-700" /></div>
            <div className="relative flex justify-center"><span className="bg-white px-3 text-xs uppercase tracking-wide text-slate-400 dark:bg-slate-900 dark:text-slate-500">{t("or")}</span></div>
          </div>

          <Button type="button" variant="secondary" className="w-full" onClick={handleGoogle}>
            <GoogleIcon /> {t("signInWithGoogle")}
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
