"use client";

import { useState } from "react";
import { Trash2, Plus, Save } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useStore } from "@/components/providers/MockStoreProvider";
import { useSettings } from "@/components/providers/SettingsProvider";
import { formatCurrency } from "@/lib/format";

const COLORS = ["#0f766e", "#1d4ed8", "#c2410c", "#7c3aed", "#be185d", "#059669", "#475569"];

export function ManageCardsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { cards, addCard, deleteCard, adjustCardBalance } = useStore();
  const { t } = useSettings();
  const [cardNumber, setCardNumber] = useState("");
  const [supplierCompany, setSupplierCompany] = useState("");
  const [balance, setBalance] = useState("");
  const [colorCode, setColorCode] = useState(COLORS[0]);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Record<string, string>>({});
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setError(null);
    if (!cardNumber || !supplierCompany || balance === "") return setError("err_card_fields_required");
    const res = await addCard({ cardNumber, supplierCompany, balance: Number(balance), colorCode });
    if (!res.ok) return setError(res.error);
    setCardNumber(""); setSupplierCompany(""); setBalance(""); setColorCode(COLORS[Math.floor(Math.random() * COLORS.length)]);
  };

  return (
    <>
      <Modal open={open} onClose={onClose} title={t("manageCards")} subtitle={t("manageCardsDesc")} wide>
        {error && <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">{t(error)}</div>}
        <form onSubmit={submit} className="mb-6 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/50">
          <p className="mb-3 text-sm font-semibold text-slate-800 dark:text-slate-100">{t("addNewCard")}</p>
          <div className="grid gap-3 md:grid-cols-5">
            <Input label={t("cardNumber")} value={cardNumber} onChange={(e) => setCardNumber(e.target.value)} placeholder="FC-1005-0000" />
            <Input label={t("supplier")} value={supplierCompany} onChange={(e) => setSupplierCompany(e.target.value)} placeholder={t("supplier")} />
            <Input label={t("initialBalance")} type="number" min="0" step="0.01" value={balance} onChange={(e) => setBalance(e.target.value)} placeholder="0.00" />
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">{t("color")}</span>
              <div className="flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-600 dark:bg-slate-900">
                <input type="color" value={colorCode} onChange={(e) => setColorCode(e.target.value)} className="h-8 w-10 cursor-pointer rounded border-0 bg-transparent p-0" />
                <div className="flex gap-1">
                  {COLORS.slice(0, 5).map((c) => <button key={c} type="button" onClick={() => setColorCode(c)} className="h-5 w-5 rounded-full border border-white ring-1 ring-slate-200 dark:ring-slate-600" style={{ backgroundColor: c }} aria-label={c} />)}
                </div>
              </div>
            </label>
            <div className="flex items-end"><Button type="submit" className="w-full"><Plus size={16} /> {t("add")}</Button></div>
          </div>
        </form>

        <div className="max-h-[45vh] overflow-auto rounded-xl border border-slate-200 dark:border-slate-700">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-800 dark:text-slate-400">
              <tr>{[t("card"), t("supplier"), t("balance"), t("adjustBalance"), t("action")].map((h) => <th key={h} className="whitespace-nowrap border-b border-slate-200 px-4 py-3 font-semibold dark:border-slate-700">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {cards.map((c) => (
                <tr key={c.id}>
                  <td className="whitespace-nowrap px-4 py-3"><div className="flex items-center gap-2"><span className="h-3 w-3 rounded-full" style={{ backgroundColor: c.colorCode }} /><span className="font-medium text-slate-900 dark:text-slate-100">{c.cardNumber}</span></div></td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-700 dark:text-slate-200">{c.supplierCompany}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-700 dark:text-slate-200">{formatCurrency(c.balance, c.currency)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <input type="number" min="0" step="0.01" value={editing[c.id] ?? String(c.balance)} onChange={(e) => setEditing((p) => ({ ...p, [c.id]: e.target.value }))} className="w-32 rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm outline-none focus:border-teal-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100" />
                      <button onClick={async () => { await adjustCardBalance(c.id, Number(editing[c.id] ?? c.balance)); }} className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"><Save size={13} /> {t("save")}</button>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <button onClick={() => setDeleteId(c.id)} className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-700 dark:text-slate-400 dark:hover:bg-rose-950/30 dark:hover:text-rose-400" title={t("deleteCard")} aria-label={t("deleteCard")}><Trash2 size={16} /></button>
                  </td>
                </tr>
              ))}
              {cards.length === 0 && <tr><td colSpan={5} className="px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400">{t("noCardsYet")}</td></tr>}
            </tbody>
          </table>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={async () => {
          if (deleteId) await deleteCard(deleteId);
          setDeleteId(null);
        }}
        title={t("confirmDeleteTitle")}
        message={`${t("confirmDeleteCardMsg")} ${t("irreversible")}`}
        confirmLabel={t("delete")}
        cancelLabel={t("cancel")}
      />
    </>
  );
}
