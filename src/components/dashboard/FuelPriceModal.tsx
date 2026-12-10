"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useStore } from "@/components/providers/MockStoreProvider";
import { useSettings } from "@/components/providers/SettingsProvider";
import { formatDateTime, formatCurrency } from "@/lib/format";

export function FuelPriceModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return <FuelPriceForm onClose={onClose} />;
}

function FuelPriceForm({ onClose }: { onClose: () => void }) {
  const { fuelPrices, updateFuelPrice } = useStore();
  const { t } = useSettings();
  const current = fuelPrices[0];
  const [price, setPrice] = useState(String(current?.unitPrice ?? 1.25));
  const [saved, setSaved] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateFuelPrice(Number(price));
    setSaved(true);
    setTimeout(() => { setSaved(false); onClose(); }, 600);
  };

  return (
    <Modal open onClose={onClose} title={t("fuelPrice")} subtitle={t("fuelPriceDesc")}>
      {current && (
        <div className="mb-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
          {t("unitPrice")}: <span className="font-semibold text-slate-900 dark:text-slate-100">{formatCurrency(current.unitPrice)}</span> {t("perLiter")}
          <span className="text-slate-400 dark:text-slate-500"> · {t("updated")} {formatDateTime(current.updatedAt)} — {current.updatedBy}</span>
        </div>
      )}
      <form onSubmit={submit} className="space-y-4">
        <Input label={t("unitPrice")} type="number" min="0" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} required />
        {saved && <p className="text-sm text-emerald-700 dark:text-emerald-300">{t("saveChanges")}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>{t("cancel")}</Button>
          <Button type="submit">{t("save")}</Button>
        </div>
      </form>
    </Modal>
  );
}
