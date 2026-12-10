"use client";

import { useState } from "react";
import { Trash2, Plus, Users, Car } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useStore } from "@/components/providers/MockStoreProvider";
import { useSettings } from "@/components/providers/SettingsProvider";

export function ManageFleetModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { drivers, vehicles, addDriver, deleteDriver, addVehicle, deleteVehicle } = useStore();
  const { t } = useSettings();
  const [driverName, setDriverName] = useState("");
  const [driverPhone, setDriverPhone] = useState("");
  const [carName, setCarName] = useState("");
  const [plateNumber, setPlateNumber] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ type: "driver" | "vehicle"; id: string } | null>(null);

  const onAddDriver = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await addDriver({ name: driverName, phone: driverPhone });
    if (!res.ok) return setError(res.error);
    setDriverName(""); setDriverPhone("");
  };

  const onAddVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await addVehicle({ carName, plateNumber });
    if (!res.ok) return setError(res.error);
    setCarName(""); setPlateNumber("");
  };

  return (
    <>
      <Modal open={open} onClose={onClose} title={t("driversCars")} subtitle={t("driversCarsDesc")} wide>
        {error && <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">{t(error)}</div>}

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/50">
            <div className="mb-3 flex items-center gap-2 text-slate-800 dark:text-slate-100">
              <Users size={18} className="text-teal-700 dark:text-teal-400" />
              <p className="text-sm font-semibold">{t("drivers")}</p>
            </div>
            <form onSubmit={onAddDriver} className="mb-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
              <Input label={t("driverName")} value={driverName} onChange={(e) => setDriverName(e.target.value)} placeholder={t("fullName")} />
              <Input label={t("phone")} value={driverPhone} onChange={(e) => setDriverPhone(e.target.value)} placeholder="+252..." />
              <div className="flex items-end">
                <Button type="submit" className="w-full"><Plus size={16} /> {t("add")}</Button>
              </div>
            </form>
            <div className="max-h-56 overflow-auto rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  <tr>
                    <th className="px-3 py-2 font-semibold">{t("name")}</th>
                    <th className="px-3 py-2 font-semibold">{t("phone")}</th>
                    <th className="px-3 py-2 font-semibold">{t("action")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {drivers.map((d) => (
                    <tr key={d.id}>
                      <td className="px-3 py-2 text-slate-800 dark:text-slate-100">{d.name}</td>
                      <td className="px-3 py-2 text-slate-500 dark:text-slate-400">{d.phone || "-"}</td>
                      <td className="px-3 py-2">
                        <button onClick={() => setDeleteTarget({ type: "driver", id: d.id })} className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700 dark:text-slate-400 dark:hover:bg-rose-950/30 dark:hover:text-rose-400" aria-label={t("deleteDriver")} title={t("deleteDriver")}>
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {drivers.length === 0 && <tr><td colSpan={3} className="px-3 py-6 text-center text-slate-500 dark:text-slate-400">{t("noDriversAdded")}</td></tr>}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/50">
            <div className="mb-3 flex items-center gap-2 text-slate-800 dark:text-slate-100">
              <Car size={18} className="text-teal-700 dark:text-teal-400" />
              <p className="text-sm font-semibold">{t("cars")}</p>
            </div>
            <form onSubmit={onAddVehicle} className="mb-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
              <Input label={t("carName")} value={carName} onChange={(e) => setCarName(e.target.value)} placeholder="e.g. Toyota Hilux" />
              <Input label={t("plateNumber")} value={plateNumber} onChange={(e) => setPlateNumber(e.target.value)} placeholder="e.g. KAA 214L" />
              <div className="flex items-end">
                <Button type="submit" className="w-full"><Plus size={16} /> {t("add")}</Button>
              </div>
            </form>
            <div className="max-h-56 overflow-auto rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  <tr>
                    <th className="px-3 py-2 font-semibold">{t("carName")}</th>
                    <th className="px-3 py-2 font-semibold">{t("plateNumber")}</th>
                    <th className="px-3 py-2 font-semibold">{t("action")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {vehicles.map((v) => (
                    <tr key={v.id}>
                      <td className="px-3 py-2 text-slate-800 dark:text-slate-100">{v.carName}</td>
                      <td className="px-3 py-2 text-slate-500 dark:text-slate-400">{v.plateNumber}</td>
                      <td className="px-3 py-2">
                        <button onClick={() => setDeleteTarget({ type: "vehicle", id: v.id })} className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700 dark:text-slate-400 dark:hover:bg-rose-950/30 dark:hover:text-rose-400" aria-label={t("deleteVehicle")} title={t("deleteVehicle")}>
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {vehicles.length === 0 && <tr><td colSpan={3} className="px-3 py-6 text-center text-slate-500 dark:text-slate-400">{t("noCarsAdded")}</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget?.type === "driver") await deleteDriver(deleteTarget.id);
          if (deleteTarget?.type === "vehicle") await deleteVehicle(deleteTarget.id);
          setDeleteTarget(null);
        }}
        title={t("confirmDeleteTitle")}
        message={`${deleteTarget?.type === "driver" ? t("confirmDeleteDriverMsg") : t("confirmDeleteVehicleMsg")} ${t("irreversible")}`}
        confirmLabel={t("delete")}
        cancelLabel={t("cancel")}
      />
    </>
  );
}
