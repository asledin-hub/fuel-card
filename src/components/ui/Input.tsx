"use client";
import { cn } from "@/lib/format";
import { forwardRef, type InputHTMLAttributes, type ReactNode } from "react";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { label?: string; error?: string; icon?: ReactNode }>(
  function Input({ label, error, icon, className, id, ...props }, ref) {
    const inputId = id || props.name;
    return (
      <label className="block">
        {label && <span className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">{label}</span>}
        <div className="relative">
          {icon && <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500">{icon}</span>}
          <input
            ref={ref}
            id={inputId}
            className={cn(
              "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:ring-teal-900/40",
              Boolean(icon) && "pl-10",
              error && "border-rose-400 focus:border-rose-500 focus:ring-rose-100",
              className
            )}
            {...props}
          />
        </div>
        {error && <span className="mt-1 block text-xs text-rose-600">{error}</span>}
      </label>
    );
  }
);
