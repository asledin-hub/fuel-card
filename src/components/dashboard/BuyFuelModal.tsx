"use client";

import { useMemo, useState } from "react";
import { Droplets, Calculator } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { useStore } from "@/components/providers/MockStoreProvider";
import { useSettings } from "@/components/providers/SettingsProvider";
import { formatCurrency } from "@/lib/format";

const FUEL_TYPES = ["Diesel", "Petrol", "Gasoline", "Super"] as const;

export function BuyFuelModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return <BuyFuelForm onClose={onClose} />;
}

function BuyFuelForm({ onClose }: { onClose: () => void }) {
  const { cards, fuelPrices, drivers, vehicles, addTransaction } = useStore();
  const { t } = useSettings();

  const latestByType = useMemo(() => {
    const map = new Map<string, (typeof fuelPrices)[number]>();
    for (const p of fuelPrices) {
      if (!map.has(p.fuelType)) map.set(p.fuelType, p);
    }
    return map;
  }, [fuelPrices]);

  const defaultFuelType = FUEL_TYPES.find((type) => latestByType.has(type)) ?? "Diesel";
  const [fuelType, setFuelType] = useState<string>(defaultFuelType);
  const [cardId, setCardId] = useState("");
  const [liters, setLiters] = useState("");
  const [unitPrice, setUnitPrice] = useState(String(latestByType.get(defaultFuelType)?.unitPrice ?? fuelPrices[0]?.unitPrice ?? 1.25));
  const [driverId, setDriverId] = useState("");
  const [vehicleId, setVehicleId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const selectedCard = useMemo(() => cards.find((c) => c.id === cardId), [cards, cardId]);
  const selectedVehicle = useMemo(() => vehicles.find((v) => v.id === vehicleId), [vehicles, vehicleId]);
  const total = (Number(liters) || 0) * (Number(unitPrice) || 0);

  const close = () => onClose();

  const onFuelTypeChange = (next: string) => {
    setFuelType(next);
    const found = latestByType.get(next);
    if (found) setUnitPrice(String(found.unitPrice));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setOk(null);
    if (!cardId) return setError("err_card_required");
    if (!liters || Number(liters) <= 0) return setError("err_liters_invalid");
    if (!unitPrice || Number(unitPrice) <= 0) return setError("err_unit_price_invalid");
    if (!driverId) return setError("err_driver_required");
    if (!vehicleId) return setError("err_vehicle_required");

    setSaving(true);
    const res = await addTransaction({
      cardId,
      driverId,
      vehicleId,
      liters: Number(liters),
      unitPrice: Number(unitPrice),
    });
    setSaving(false);
    if (!res.ok) return setError(res.error);
    setOk("purchaseRecorded");
    setTimeout(() => {
      close();
    }, 700);
  };

  return (
    <Modal open onClose={close} title={t("buyFuel")} subtitle={t("buyFuelDesc")}>
      {error && <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">{t(error)}</div>}
      {ok && <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">{t(ok)}</div>}
      <form onSubmit={submit} className="space-y-4">
        <Select label={t("fuelCard")} value={cardId} onChange={(e) => setCardId(e.target.value)} required>
          <option value="">{t("selectCard")}</option>
          {cards.map((c) => (
            <option key={c.id} value={c.id}>{c.cardNumber} - {c.supplierCompany} ({formatCurrency(c.balance, c.currency)})</option>
          ))}
        </Select>

        {selectedCard && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-300">
            <span className="font-medium text-slate-800 dark:text-slate-100">{t("supplier")}:</span> {selectedCard.supplierCompany} &nbsp;|&nbsp; <span className="font-medium text-slate-800 dark:text-slate-100">{t("balance")}:</span> {formatCurrency(selectedCard.balance, selectedCard.currency)}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Select label={t("fuelType")} value={fuelType} onChange={(e) => onFuelTypeChange(e.target.value)} required>
            {FUEL_TYPES.map((type) => (
              <option key={type} value={type}>{type}</option>
            ))}
          </Select>

          <Input label={t("unitPrice")} type="number" min="0" step="0.01" value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} placeholder="e.g. 1.25" required />

          <Input label={t("purchaseL")} type="number" min="0" step="0.01" value={liters} onChange={(e) => setLiters(e.target.value)} placeholder="e.g. 50" icon={<Droplets size={16} />} required />

          <Select label={t("driverName")} value={driverId} onChange={(e) => setDriverId(e.target.value)} required>
            <option value="">{t("selectDriver")}</option>
            {drivers.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </Select>

          <Select label={t("carName")} value={vehicleId} onChange={(e) => setVehicleId(e.target.value)} required>
            <option value="">{t("selectCar")}</option>
            {vehicles.map((v) => <option key={v.id} value={v.id}>{v.carName}</option>)}
          </Select>

          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">{t("plateNumber")}</span>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-200">
              {selectedVehicle?.plateNumber || t("selectCarPlateHint")}
            </div>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">{t("totalAuto")}</span>
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-100">
              <Calculator size={16} className="text-teal-700 dark:text-teal-400" />
              {formatCurrency(total || 0)}
            </div>
          </label>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={close}>{t("cancel")}</Button>
          <Button type="submit" disabled={saving}>{t("savePurchase")}</Button>
        </div>
      </form>
    </Modal>
  );
}
