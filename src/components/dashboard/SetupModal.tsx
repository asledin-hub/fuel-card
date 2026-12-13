"use client";

import { useState } from "react";
import { Car, CreditCard, Droplets, UserPlus, Users } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { useStore } from "@/components/providers/MockStoreProvider";
import { useSettings } from "@/components/providers/SettingsProvider";

const FUEL_TYPES = ["Diesel", "Petrol", "Gasoline", "Super"] as const;

export function SetupModal({ open }: { open: boolean }) {
  const { cards, drivers, vehicles, fuelPrices, addCard, addDriver, addVehicle, updateFuelPrice, inviteUser } = useStore();
  const { t } = useSettings();

  const [cardNumber, setCardNumber] = useState("");
  const [supplier, setSupplier] = useState("");
  const [balance, setBalance] = useState("");
  const [driverName, setDriverName] = useState("");
  const [driverPhone, setDriverPhone] = useState("");
  const [carName, setCarName] = useState("");
  const [plateNumber, setPlateNumber] = useState("");
  const [fuelType, setFuelType] = useState<string>("Diesel");
  const [unitPrice, setUnitPrice] = useState("0");
  const [staffName, setStaffName] = useState("");
  const [staffEmail, setStaffEmail] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const hasCard = cards.length > 0;
  const hasDriver = drivers.length > 0;
  const hasVehicle = vehicles.length > 0;
  const hasPrice = fuelPrices.length > 0;
  const done = hasCard && hasDriver && hasVehicle && hasPrice;

  const run = async (key: string, fn: () => Promise<{ ok: boolean; error?: string; message?: string }>, success: string, clear?: () => void) => {
    setErr(null);
    setMsg(null);
    setBusy(key);
    const res = await fn();
    setBusy(null);
    if (!res.ok) {
      setErr(res.error || "Something went wrong");
      return;
    }
    setMsg(success);
    clear?.();
  };

  if (!open) return null;

  return (
    <Modal open onClose={() => {}} dismissible={false} wide title="Company setup" subtitle="Complete these required steps before using the dashboard.">
      {err && <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">{t(err) === err ? err : t(err)}</div>}
      {msg && <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">{msg}</div>}

      <div className="space-y-5">
        <section className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100"><CreditCard size={16} className="text-teal-700" /> Fuel card {hasCard ? <span className="text-emerald-600">(done)</span> : <span className="text-amber-600">(required)</span>}</div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Input label="Card number" value={cardNumber} onChange={(e) => setCardNumber(e.target.value)} placeholder="1234..." />
            <Input label="Supplier" value={supplier} onChange={(e) => setSupplier(e.target.value)} placeholder="Supplier" />
            <Input label="Initial balance" type="number" min="0" step="0.01" value={balance} onChange={(e) => setBalance(e.target.value)} placeholder="0" />
          </div>
          <div className="mt-3"><Button type="button" disabled={busy === "card"} onClick={() => run("card", () => addCard({ cardNumber, supplierCompany: supplier, balance: Number(balance || 0), colorCode: "#0f766e" }), "Card added.", () => { setCardNumber(""); setSupplier(""); setBalance(""); })}>Add card</Button></div>
        </section>

        <section className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100"><UserPlus size={16} className="text-teal-700" /> Driver {hasDriver ? <span className="text-emerald-600">(done)</span> : <span className="text-amber-600">(required)</span>}</div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="Driver name" value={driverName} onChange={(e) => setDriverName(e.target.value)} placeholder="Driver name" />
            <Input label="Phone (optional)" value={driverPhone} onChange={(e) => setDriverPhone(e.target.value)} placeholder="+964..." />
          </div>
          <div className="mt-3"><Button type="button" disabled={busy === "driver"} onClick={() => run("driver", () => addDriver({ name: driverName, phone: driverPhone || undefined }), "Driver added.", () => { setDriverName(""); setDriverPhone(""); })}>Add driver</Button></div>
        </section>

        <section className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100"><Car size={16} className="text-teal-700" /> Car {hasVehicle ? <span className="text-emerald-600">(done)</span> : <span className="text-amber-600">(required)</span>}</div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="Car name" value={carName} onChange={(e) => setCarName(e.target.value)} placeholder="Toyota Hilux" />
            <Input label="Plate number" value={plateNumber} onChange={(e) => setPlateNumber(e.target.value)} placeholder="ABC-1234" />
          </div>
          <div className="mt-3"><Button type="button" disabled={busy === "vehicle"} onClick={() => run("vehicle", () => addVehicle({ carName, plateNumber }), "Car added.", () => { setCarName(""); setPlateNumber(""); })}>Add car</Button></div>
        </section>

        <section className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100"><Droplets size={16} className="text-teal-700" /> Fuel price {hasPrice ? <span className="text-emerald-600">(done)</span> : <span className="text-amber-600">(required)</span>}</div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Select label="Fuel type" value={fuelType} onChange={(e) => setFuelType(e.target.value)}>
              {FUEL_TYPES.map((x) => <option key={x} value={x}>{x}</option>)}
            </Select>
            <Input label="Unit price" type="number" min="0" step="0.01" value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} />
          </div>
          <div className="mt-3"><Button type="button" disabled={busy === "price"} onClick={() => run("price", () => updateFuelPrice({ fuelType, unitPrice: Number(unitPrice) }), "Fuel price saved.")}>Save fuel price</Button></div>
        </section>

        <section className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100"><Users size={16} className="text-teal-700" /> Staff user <span className="text-slate-400">(optional)</span></div>
          <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">Invite a staff user to enter transactions. They will register with this email, then sign in.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="Staff name" value={staffName} onChange={(e) => setStaffName(e.target.value)} placeholder="Name" />
            <Input label="Staff email" value={staffEmail} onChange={(e) => setStaffEmail(e.target.value)} placeholder="staff@company.com" />
          </div>
          <div className="mt-3"><Button type="button" variant="secondary" disabled={busy === "staff"} onClick={() => run("staff", () => inviteUser({ name: staffName, email: staffEmail }), "Staff invite created.", () => { setStaffName(""); setStaffEmail(""); })}>Invite staff</Button></div>
        </section>

        {done && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">Setup complete. You can start using the dashboard.</div>}
      </div>
    </Modal>
  );
}
