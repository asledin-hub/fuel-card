"use client";

import { useMemo, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { useStore } from "@/components/providers/MockStoreProvider";
import { useSettings } from "@/components/providers/SettingsProvider";
import { formatDateTime, formatCurrency } from "@/lib/format";

const FUEL_TYPES = ["Diesel", "Petrol", "Gasoline", "Super"] as const;

export function FuelPriceModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return <FuelPriceForm onClose={onClose} />;
}

function FuelPriceForm({ onClose }: { onClose: () => void }) {
  const { fuelPrices, updateFuelPrice } = useStore();
  const { t } = useSettings();
  const [fuelType, setFuelType] = useState<string>(fuelPrices[0]?.fuelType ?? "Diesel");

  const latestByType = useMemo(() => {
    const map = new Map<string, (typeof fuelPrices)[number]>();
    for (const p of fuelPrices) {
      if (!map.has(p.fuelType)) map.set(p.fuelType, p);
    }
    return map;
  }, [fuelPrices]);

  const current = latestByType.get(fuelType) ?? fuelPrices[0];
  const [price, setPrice] = useState(String(current?.unitPrice ?? 1.25));
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onChangeType = (next: string) => {
    setFuelType(next);
    const found = latestByType.get(next);
    if (found) setPrice(String(found.unitPrice));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await updateFuelPrice({ fuelType, unitPrice: Number(price) });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setSaved(true);
    setTimeout(() => {
      setSaved(false);
      onClose();
    }, 600);
  };

  return (
    <Modal open onClose={onClose} title={t("fuelPrice")} subtitle={t("fuelPriceDesc")}>
      <div className="mb-4 space-y-2">
        {FUEL_TYPES.map((type) => {
          const p = latestByType.get(type);
          return (
            <div key={type} className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800">
              <span className="font-medium text-slate-800 dark:text-slate-100">{type}</span>
              <span className="text-slate-600 dark:text-slate-300">
                {p ? (
                  <>
                    <span className="font-semibold text-slate-900 dark:text-slate-100">{formatCurrency(p.unitPrice)}</span>
                    <span className="text-slate-400 dark:text-slate-500"> / L</span>
                  </>
                ) : (
                  <span className="text-slate-400 dark:text-slate-500">—</span>
                )}
              </span>
            </div>
          );
        })}
      </div>

      {current && (
        <div className="mb-4 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
          {t("updated")}: {formatDateTime(current.updatedAt)} — {current.updatedBy}
        </div>
      )}

      <form onSubmit={submit} className="space-y-4">
        <Select label={t("fuelType")} value={fuelType} onChange={(e) => onChangeType(e.target.value)}>
          {FUEL_TYPES.map((type) => (
            <option key={type} value={type}>{type}</option>
          ))}
        </Select>
        <Input label={t("unitPrice")} type="number" min="0" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} required />
        {error && <p className="text-sm text-rose-700 dark:text-rose-300">{t(error)}</p>}
        {saved && <p className="text-sm text-emerald-700 dark:text-emerald-300">{t("saveChanges")}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>{t("cancel")}</Button>
          <Button type="submit">{t("save")}</Button>
        </div>
      </form>
    </Modal>
  );
}
