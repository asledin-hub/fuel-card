"use client";
import { X } from "lucide-react";
import { useEffect } from "react";
import { cn } from "@/lib/format";

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  wide,
  dismissible = true,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  wide?: boolean;
  dismissible?: boolean;
}) {
  useEffect(() => {
    if (!open || !dismissible) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, dismissible]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/45 backdrop-blur-[2px]" onClick={dismissible ? onClose : undefined} />
      <div className={cn(
        "relative z-10 w-full rounded-2xl bg-white shadow-2xl border border-slate-200 max-h-[92vh] overflow-auto dark:bg-slate-900 dark:border-slate-700",
        wide ? "max-w-5xl" : "max-w-lg"
      )}>
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-4 sticky top-0 bg-white rounded-t-2xl dark:bg-slate-900 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
            {subtitle && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}
          </div>
          {dismissible && (
            <button onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200" aria-label="Close">
              <X size={18} />
            </button>
          )}
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  );
}
