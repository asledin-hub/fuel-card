"use client";

import { useEffect, useMemo, useState } from "react";
import { Clock, CreditCard } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { useStore } from "@/components/providers/MockStoreProvider";
import { useSettings } from "@/components/providers/SettingsProvider";
import { formatDateTime } from "@/lib/format";

export function CardAssignModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return <CardAssignForm onClose={onClose} />;
}

function CardAssignForm({ onClose }: { onClose: () => void }) {
  const { cards, drivers, vehicles, assignCard } = useStore();
  const { t } = useSettings();
  const [cardId, setCardId] = useState("");
  const [driverId, setDriverId] = useState("");
  const [vehicleId, setVehicleId] = useState("");
  const [now, setNow] = useState<Date>(() => new Date());
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const selectedVehicle = useMemo(() => vehicles.find((v) => v.id === vehicleId), [vehicles, vehicleId]);

  useEffect(() => {
    const tmr = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(tmr);
  }, []);

  const close = () => onClose();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setOk(null);
    if (!cardId || !driverId || !vehicleId) return setError("err_assign_fields_required");
    setSaving(true);
    const res = await assignCard({ cardId, driverId, vehicleId });
    setSaving(false);
    if (!res.ok) return setError(res.error);
    setOk("cardAssignedOk");
    setTimeout(() => close(), 700);
  };

  return (
    <Modal open onClose={close} title={t("assignCardToDriver")} subtitle={t("assignCardDesc")}>
      {error && <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">{t(error)}</div>}
      {ok && <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">{t(ok)}</div>}
      <form onSubmit={submit} className="space-y-4">
        <Select label={t("cardNumber")} value={cardId} onChange={(e) => setCardId(e.target.value)} required>
          <option value="">{t("selectCard")}</option>
          {cards.map((c) => <option key={c.id} value={c.id}>{c.cardNumber} — {c.supplierCompany}</option>)}
        </Select>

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
          <span className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">{t("assignedAt")}</span>
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-300">
            <Clock size={16} className="text-teal-700 dark:text-teal-400" />
            <span>{formatDateTime(now)}</span>
            <span className="ms-auto text-xs text-slate-400 dark:text-slate-500">{t("recordedAutomatically")}</span>
          </div>
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={close}>{t("cancel")}</Button>
          <Button type="submit" disabled={saving}><CreditCard size={16} /> {t("assignCard")}</Button>
        </div>
      </form>
    </Modal>
  );
}
