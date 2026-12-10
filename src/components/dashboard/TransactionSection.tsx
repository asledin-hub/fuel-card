"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, Pencil, Trash2, Printer, Download, X, ChevronDown } from "lucide-react";
import { useStore } from "@/components/providers/MockStoreProvider";
import { useSettings } from "@/components/providers/SettingsProvider";
import { formatCurrency, formatDateTime, formatLiters } from "@/lib/format";
import { canDeleteTransaction, canEditTransaction, canPrintReport } from "@/lib/permissions";
import { buildTransactionRows, exportTransactionsCsv, exportTransactionsExcel } from "@/lib/export";
import type { Transaction } from "@/types/transaction";
import { Modal } from "@/components/ui/Modal";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";

type SortBy = "newest" | "oldest" | "total";

export function TransactionSection({ globalSearch }: { globalSearch: string }) {
  const { transactions, cards, drivers, vehicles, session, updateTransaction, deleteTransaction } = useStore();
  const { t } = useSettings();
  const role = session?.user.role ?? "user";

  const [cardFilter, setCardFilter] = useState("all");
  const [driverFilter, setDriverFilter] = useState("all");
  const [plateFilter, setPlateFilter] = useState("all");
  const [supplierFilter, setSupplierFilter] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [sortBy, setSortBy] = useState<SortBy>("newest");
  const [page, setPage] = useState(1);
  const [editTx, setEditTx] = useState<Transaction | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const pageSize = 10;

  const cardOptions = useMemo(() => Array.from(new Set(transactions.map((x) => x.cardNumber))), [transactions]);
  const driverOptions = useMemo(() => Array.from(new Set(transactions.map((x) => x.driverName))), [transactions]);
  const plateOptions = useMemo(() => Array.from(new Set(transactions.map((x) => x.plateNumber))), [transactions]);
  const supplierOptions = useMemo(() => Array.from(new Set(transactions.map((x) => x.supplierName))), [transactions]);

  const filtered = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (cardFilter !== "all" && tx.cardNumber !== cardFilter) return false;
      if (driverFilter !== "all" && tx.driverName !== driverFilter) return false;
      if (plateFilter !== "all" && tx.plateNumber !== plateFilter) return false;
      if (supplierFilter !== "all" && tx.supplierName !== supplierFilter) return false;
      if (from && new Date(tx.orderDateTime) < new Date(from)) return false;
      if (to) {
        const toDate = new Date(to);
        toDate.setHours(23, 59, 59, 999);
        if (new Date(tx.orderDateTime) > toDate) return false;
      }
      if (q) {
        const hay = [tx.orderId, tx.cardNumber, tx.supplierName, tx.driverName, tx.carName, tx.plateNumber, tx.createdByName]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [transactions, cardFilter, driverFilter, plateFilter, supplierFilter, from, to, globalSearch]);

  const sorted = useMemo(() => {
    const list = [...filtered];
    if (sortBy === "newest") list.sort((a, b) => +new Date(b.orderDateTime) - +new Date(a.orderDateTime));
    if (sortBy === "oldest") list.sort((a, b) => +new Date(a.orderDateTime) - +new Date(b.orderDateTime));
    if (sortBy === "total") list.sort((a, b) => b.totalPrice - a.totalPrice);
    return list;
  }, [filtered, sortBy]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageItems = sorted.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  useEffect(() => {
    if (page !== currentPage) setPage(currentPage);
  }, [page, currentPage]);

  const resetFilters = () => {
    setCardFilter("all");
    setDriverFilter("all");
    setPlateFilter("all");
    setSupplierFilter("all");
    setFrom("");
    setTo("");
    setSortBy("newest");
    setPage(1);
  };

  const exportRows = () =>
    buildTransactionRows(sorted, {
      orderId: t("orderId"),
      orderDateTime: t("orderDateTime"),
      cardNumber: t("cardNumber"),
      supplier: t("supplier"),
      purchaseL: t("purchaseL"),
      unitPrice: t("unitPrice"),
      totalPrice: t("totalPrice"),
      driver: t("driver"),
      carName: t("carName"),
      plateNumber: t("plateNumber"),
      createdBy: t("createdBy"),
    });

  const onExportExcel = () => {
    if (sorted.length === 0) return;
    void exportTransactionsExcel(exportRows(), t("transactions"));
  };

  const onExportCsv = () => {
    if (sorted.length === 0) return;
    void exportTransactionsCsv(exportRows());
  };

  const onSaveEdit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editTx) return;
    const fd = new FormData(e.currentTarget);
    const cardId = String(fd.get("cardId"));
    const driverId = String(fd.get("driverId"));
    const vehicleId = String(fd.get("vehicleId"));
    const liters = Number(fd.get("liters"));
    const unitPrice = Number(fd.get("unitPrice"));
    setSavingEdit(true);
    const res = await updateTransaction(editTx.id, {
      cardId,
      driverId,
      vehicleId,
      liters,
      unitPrice,
    });
    setSavingEdit(false);
    if (res.ok) setEditTx(null);
  };

  const noExport = sorted.length === 0;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900 print:border-slate-300 print:shadow-none">
      <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">{t("transactions")}</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">{t("transactionsDesc")}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <label className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
              <span className="hidden sm:inline">{t("sort")}</span>
              <div className="relative">
                <select
                  value={sortBy}
                  onChange={(e) => { setSortBy(e.target.value as SortBy); setPage(1); }}
                  className="appearance-none rounded-lg border border-slate-300 bg-white py-2 ps-2.5 pe-8 text-sm text-slate-700 outline-none focus:border-teal-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                  aria-label={t("sort")}
                >
                  <option value="newest">{t("newestFirst")}</option>
                  <option value="oldest">{t("oldestFirst")}</option>
                  <option value="total">{t("highestTotal")}</option>
                </select>
                <ChevronDown size={15} aria-hidden="true" className="pointer-events-none absolute end-2.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
              </div>
            </label>
            <button onClick={onExportCsv} disabled={noExport} title={noExport ? t("noDataToExport") : t("exportCsv")} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700">
              <Download size={16} /> {t("exportCsv")}
            </button>
            <button onClick={onExportExcel} disabled={noExport} title={noExport ? t("noDataToExport") : t("exportExcel")} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700">
              <Download size={16} /> {t("exportExcel")}
            </button>
            {canPrintReport(role) && (
              <button onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-3 py-2 text-sm font-medium text-white hover:bg-teal-800">
                <Printer size={16} /> {t("printReport")}
              </button>
            )}
          </div>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-6 print:hidden">
          <FilterSelect label={t("card")} value={cardFilter} onChange={(v) => { setCardFilter(v); setPage(1); }} options={cardOptions} allLabel={t("allCards")} />
          <FilterSelect label={t("driver")} value={driverFilter} onChange={(v) => { setDriverFilter(v); setPage(1); }} options={driverOptions} allLabel={t("allDrivers")} />
          <FilterSelect label={t("plateNumber")} value={plateFilter} onChange={(v) => { setPlateFilter(v); setPage(1); }} options={plateOptions} allLabel={t("allPlates")} />
          <FilterSelect label={t("supplier")} value={supplierFilter} onChange={(v) => { setSupplierFilter(v); setPage(1); }} options={supplierOptions} allLabel={t("allSuppliers")} />
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">{t("from")}</span>
            <input type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-teal-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100" />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">{t("to")}</span>
            <div className="flex gap-2">
              <input type="date" value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-teal-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100" />
              <button onClick={resetFilters} className="rounded-lg border border-slate-300 px-3 py-2 text-slate-600 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800" title={t("clearFilters")} aria-label={t("clearFilters")}>
                <X size={16} />
              </button>
            </div>
          </label>
        </div>
        {globalSearch && (
          <p className="mt-3 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 print:hidden">
            <Search size={14} /> {t("globalSearch")}: <span className="font-medium text-slate-700 dark:text-slate-200">{globalSearch}</span>
          </p>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            <tr>
              {["orderId", "orderDateTime", "cardNumber", "supplier", "purchaseL", "unitPrice", "totalPrice", "driver", "carName", "plateNumber", "createdBy", "actions"].map((h) => (
                <th key={h} className={`px-4 py-3 font-semibold whitespace-nowrap ${h === "actions" ? "print:hidden" : ""}`}>{t(h)}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {pageItems.map((tx) => (
              <tr key={tx.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
                <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-100 whitespace-nowrap">{tx.orderId}</td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">{formatDateTime(tx.orderDateTime)}</td>
                <td className="px-4 py-3 text-slate-700 dark:text-slate-200 whitespace-nowrap">{tx.cardNumber}</td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">{tx.supplierName}</td>
                <td className="px-4 py-3 text-slate-700 dark:text-slate-200">{formatLiters(tx.liters)}</td>
                <td className="px-4 py-3 text-slate-700 dark:text-slate-200">{formatCurrency(tx.unitPrice)}</td>
                <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">{formatCurrency(tx.totalPrice)}</td>
                <td className="px-4 py-3 text-slate-700 dark:text-slate-200 whitespace-nowrap">{tx.driverName}</td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">{tx.carName}</td>
                <td className="px-4 py-3 text-slate-700 dark:text-slate-200 whitespace-nowrap">{tx.plateNumber}</td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">{tx.createdByName}</td>
                <td className="px-4 py-3 print:hidden">
                  <div className="flex items-center gap-1">
                    {canEditTransaction(role) && (
                      <button onClick={() => setEditTx(tx)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-teal-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-teal-400" aria-label={t("edit")} title={t("edit")}>
                        <Pencil size={15} />
                      </button>
                    )}
                    {canDeleteTransaction(role) && (
                      <button onClick={() => setDeleteId(tx.id)} className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-700 dark:text-slate-400 dark:hover:bg-rose-950/30 dark:hover:text-rose-400" aria-label={t("delete")} title={t("delete")}>
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {pageItems.length === 0 && (
              <tr>
                <td colSpan={12} className="px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400">{t("noTransactions")}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 text-sm text-slate-600 dark:border-slate-800 dark:text-slate-300 sm:flex-row sm:items-center sm:justify-between print:hidden">
        <p>{t("showing")} <span className="font-medium text-slate-800 dark:text-slate-100">{pageItems.length}</span> {t("of")} <span className="font-medium text-slate-800 dark:text-slate-100">{sorted.length}</span> {t("filteredTransactions")}</p>
        <div className="flex items-center gap-2">
          <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={currentPage === 1} className="rounded-lg border border-slate-300 px-3 py-1.5 disabled:cursor-not-allowed disabled:opacity-50 hover:bg-slate-50 dark:border-slate-600 dark:hover:bg-slate-800">{t("previous")}</button>
          <span className="px-2">{t("page")} {currentPage} / {totalPages}</span>
          <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} className="rounded-lg border border-slate-300 px-3 py-1.5 disabled:cursor-not-allowed disabled:opacity-50 hover:bg-slate-50 dark:border-slate-600 dark:hover:bg-slate-800">{t("next")}</button>
        </div>
      </div>

      <Modal open={!!editTx} onClose={() => setEditTx(null)} title={t("editTransaction")} subtitle={editTx?.orderId}>
        {editTx && (
          <form onSubmit={onSaveEdit} className="grid gap-4 sm:grid-cols-2">
            <Select label={t("cardNumber")} name="cardId" defaultValue={editTx.cardId}>
              {cards.map((c) => <option key={c.id} value={c.id}>{c.cardNumber}</option>)}
            </Select>
            <Select label={t("driver")} name="driverId" defaultValue={drivers.find((d) => d.name === editTx.driverName)?.id ?? ""}>
              {drivers.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </Select>
            <Select label={t("carName")} name="vehicleId" defaultValue={vehicles.find((v) => v.plateNumber === editTx.plateNumber)?.id ?? ""}>
              {vehicles.map((v) => <option key={v.id} value={v.id}>{v.carName} ({v.plateNumber})</option>)}
            </Select>
            <Input label={t("purchaseL")} name="liters" type="number" step="0.01" defaultValue={editTx.liters} />
            <Input label={t("unitPrice")} name="unitPrice" type="number" step="0.01" defaultValue={editTx.unitPrice} />
            <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setEditTx(null)}>{t("cancel")}</Button>
              <Button type="submit" disabled={savingEdit}>{t("saveChanges")}</Button>
            </div>
          </form>
        )}
      </Modal>
      <ConfirmDialog
        open={!!deleteId}
        title={t("deleteTransaction")}
        message={t("confirmDeleteTransactionMsg")}
        confirmLabel={t("delete")}
        cancelLabel={t("cancel")}
        onConfirm={async () => {
          if (deleteId) await deleteTransaction(deleteId);
          setDeleteId(null);
        }}
        onClose={() => setDeleteId(null)}
      />
    </section>
  );
}

function FilterSelect({ label, value, onChange, options, allLabel }: { label: string; value: string; onChange: (v: string) => void; options: string[]; allLabel: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</span>
      <div className="relative">
        <select value={value} onChange={(e) => onChange(e.target.value)} className="w-full appearance-none rounded-lg border border-slate-300 bg-white px-3 py-2 pe-9 text-sm text-slate-700 outline-none focus:border-teal-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100">
          <option value="all">{allLabel}</option>
          {options.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
        <ChevronDown size={16} aria-hidden="true" className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
      </div>
    </label>
  );
}
