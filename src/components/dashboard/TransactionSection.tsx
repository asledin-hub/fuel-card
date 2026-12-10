"use client";

import { useMemo, useState } from "react";
import { Eye, Pencil, Trash2, Printer, ChevronLeft, ChevronRight, ChevronDown, Search, Filter, FileSpreadsheet, FileDown } from "lucide-react";
import { useStore } from "@/components/providers/MockStoreProvider";
import { useSettings } from "@/components/providers/SettingsProvider";
import { formatCurrency, formatDateTime, formatLiters } from "@/lib/format";
import { canDeleteTransaction, canEditTransaction, canPrintReport } from "@/lib/permissions";
import { buildTransactionRows, exportTransactionsCsv, exportTransactionsExcel } from "@/lib/export";
import type { Transaction } from "@/types/transaction";
import { Modal } from "@/components/ui/Modal";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

const PAGE_SIZES = [8, 12, 20];
type SortBy = "newest" | "oldest" | "total";

export function TransactionSection({ globalSearch }: { globalSearch: string }) {
  const { transactions, cards, session, updateTransaction, deleteTransaction } = useStore();
  const { t } = useSettings();
  const role = session?.user.role ?? "user";

  const [search, setSearch] = useState("");
  const [cardFilter, setCardFilter] = useState("all");
  const [driverFilter, setDriverFilter] = useState("all");
  const [carFilter, setCarFilter] = useState("all");
  const [sortBy, setSortBy] = useState<SortBy>("newest");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);

  const [viewTx, setViewTx] = useState<Transaction | null>(null);
  const [editTx, setEditTx] = useState<Transaction | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const drivers = useMemo(() => Array.from(new Set(transactions.map((tx) => tx.driverName))).sort(), [transactions]);
  const cars = useMemo(() => Array.from(new Set(transactions.map((tx) => `${tx.carName} (${tx.plateNumber})`))).sort(), [transactions]);

  const filtered = useMemo(() => {
    const q = (globalSearch + " " + search).trim().toLowerCase();
    return transactions.filter((tx) => {
      const matchesQ = !q || [tx.orderId, tx.cardNumber, tx.supplierName, tx.driverName, tx.carName, tx.plateNumber, tx.createdByName].join(" ").toLowerCase().includes(q);
      const matchesCard = cardFilter === "all" || tx.cardNumber === cardFilter;
      const matchesDriver = driverFilter === "all" || tx.driverName === driverFilter;
      const matchesCar = carFilter === "all" || `${tx.carName} (${tx.plateNumber})` === carFilter;
      return matchesQ && matchesCard && matchesDriver && matchesCar;
    });
  }, [transactions, globalSearch, search, cardFilter, driverFilter, carFilter]);

  const sorted = useMemo(() => {
    const copy = [...filtered];
    if (sortBy === "newest") copy.sort((a, b) => new Date(b.orderDateTime).getTime() - new Date(a.orderDateTime).getTime());
    if (sortBy === "oldest") copy.sort((a, b) => new Date(a.orderDateTime).getTime() - new Date(b.orderDateTime).getTime());
    if (sortBy === "total") copy.sort((a, b) => b.totalPrice - a.totalPrice);
    return copy;
  }, [filtered, sortBy]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageItems = sorted.slice((safePage - 1) * pageSize, safePage * pageSize);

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

  const onSaveEdit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editTx) return;
    const fd = new FormData(e.currentTarget);
    const liters = Number(fd.get("liters"));
    const unitPrice = Number(fd.get("unitPrice"));
    updateTransaction(editTx.id, {
      cardNumber: String(fd.get("cardNumber")),
      supplierName: String(fd.get("supplierName")),
      driverName: String(fd.get("driverName")),
      carName: String(fd.get("carName")),
      plateNumber: String(fd.get("plateNumber")),
      liters,
      unitPrice,
      totalPrice: Number((liters * unitPrice).toFixed(2)),
    });
    setEditTx(null);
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
            <Button variant="secondary" onClick={onExportExcel} disabled={noExport} title={noExport ? t("nothingToExport") : t("exportExcel")}>
              <FileSpreadsheet size={16} /> <span className="hidden sm:inline">{t("exportExcel")}</span>
            </Button>
            <Button variant="secondary" onClick={onExportCsv} disabled={noExport} title={noExport ? t("nothingToExport") : t("exportCsv")}>
              <FileDown size={16} /> <span className="hidden sm:inline">{t("exportCsv")}</span>
            </Button>
            {canPrintReport(role) && (
              <Button variant="secondary" onClick={() => window.print()}><Printer size={16} /> <span className="hidden sm:inline">{t("printReport")}</span></Button>
            )}
          </div>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4 print:hidden">
          <label className="block xl:col-span-1">
            <span className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">{t("search")}</span>
            <div className="relative">
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder={t("search") + "..."} className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:focus:ring-teal-900/40" />
            </div>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">{t("cardNumber")}</span>
            <div className="relative">
              <select value={cardFilter} onChange={(e) => { setCardFilter(e.target.value); setPage(1); }} className="w-full appearance-none rounded-xl border border-slate-300 bg-white py-2.5 ps-3 pe-9 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100">
                <option value="all">{t("allCards")}</option>
                {cards.map((c) => <option key={c.id} value={c.cardNumber}>{c.cardNumber}</option>)}
              </select>
              <ChevronDown size={15} aria-hidden="true" className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
            </div>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">{t("driver")}</span>
            <div className="relative">
              <select value={driverFilter} onChange={(e) => { setDriverFilter(e.target.value); setPage(1); }} className="w-full appearance-none rounded-xl border border-slate-300 bg-white py-2.5 ps-3 pe-9 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100">
                <option value="all">{t("allDrivers")}</option>
                {drivers.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
              <ChevronDown size={15} aria-hidden="true" className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
            </div>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">{t("carPlate")}</span>
            <div className="relative">
              <select value={carFilter} onChange={(e) => { setCarFilter(e.target.value); setPage(1); }} className="w-full appearance-none rounded-xl border border-slate-300 bg-white py-2.5 ps-3 pe-9 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100">
                <option value="all">{t("allVehicles")}</option>
                {cars.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <ChevronDown size={15} aria-hidden="true" className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
            </div>
          </label>
        </div>
      </div>

      <div className="max-h-[calc(100vh-430px)] min-h-[260px] overflow-auto print:max-h-none print:overflow-visible">
        <table className="min-w-full text-left text-sm">
          <thead className="sticky top-0 z-10 bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            <tr>
              {[t("orderId"), t("orderDateTime"), t("cardNumber"), t("supplier"), t("purchaseL"), t("unitPrice"), t("totalPrice"), t("driver"), t("carAndPlate"), t("action")].map((h) => (
                <th key={h} className="whitespace-nowrap border-b border-slate-200 px-4 py-3 font-semibold dark:border-slate-700">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {pageItems.map((tx) => (
              <tr key={tx.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
                <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-900 dark:text-slate-100">{tx.orderId}</td>
                <td className="whitespace-nowrap px-4 py-3 text-slate-600 dark:text-slate-300">{formatDateTime(tx.orderDateTime)}</td>
                <td className="whitespace-nowrap px-4 py-3 text-slate-700 dark:text-slate-200">{tx.cardNumber}</td>
                <td className="whitespace-nowrap px-4 py-3 text-slate-700 dark:text-slate-200">{tx.supplierName}</td>
                <td className="whitespace-nowrap px-4 py-3 text-slate-700 dark:text-slate-200">{formatLiters(tx.liters)}</td>
                <td className="whitespace-nowrap px-4 py-3 text-slate-700 dark:text-slate-200">{formatCurrency(tx.unitPrice)}</td>
                <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-900 dark:text-slate-100">{formatCurrency(tx.totalPrice)}</td>
                <td className="whitespace-nowrap px-4 py-3 text-slate-700 dark:text-slate-200">{tx.driverName}</td>
                <td className="whitespace-nowrap px-4 py-3 text-slate-700 dark:text-slate-200">
                  <div>{tx.carName}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">{tx.plateNumber}</div>
                </td>
                <td className="whitespace-nowrap px-4 py-3 print:hidden">
                  <div className="flex items-center gap-1">
                    <button onClick={() => setViewTx(tx)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-teal-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-teal-400" title={t("view")} aria-label={t("view")}><Eye size={16} /></button>
                    {canEditTransaction(role) && (
                      <button onClick={() => setEditTx(tx)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-blue-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-blue-400" title={t("edit")} aria-label={t("edit")}><Pencil size={16} /></button>
                    )}
                    {canDeleteTransaction(role) && (
                      <button onClick={() => setDeleteId(tx.id)} className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-700 dark:text-slate-400 dark:hover:bg-rose-950/30 dark:hover:text-rose-400" title={t("delete")} aria-label={t("delete")}><Trash2 size={16} /></button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {pageItems.length === 0 && (
              <tr>
                <td colSpan={10} className="px-4 py-14 text-center">
                  <div className="mx-auto max-w-sm">
                    <Filter size={28} className="mx-auto mb-3 text-slate-300 dark:text-slate-600" />
                    <p className="font-medium text-slate-700 dark:text-slate-200">{t("noTransactions")}</p>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{t("noTransactionsDesc")}</p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between print:hidden">
        <div className="flex items-center gap-3 text-sm text-slate-500 dark:text-slate-400">
          <span>{t("showing")} {(sorted.length === 0) ? 0 : (safePage - 1) * pageSize + 1}-{Math.min(safePage * pageSize, sorted.length)} {t("of")} {sorted.length}</span>
          <label className="flex items-center gap-2">
            <span>{t("rows")}</span>
            <div className="relative">
              <select value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }} className="appearance-none rounded-lg border border-slate-300 py-1.5 ps-2 pe-7 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100">
                {PAGE_SIZES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <ChevronDown size={14} aria-hidden="true" className="pointer-events-none absolute end-2 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
            </div>
          </label>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={safePage === 1} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800">
            <ChevronLeft size={15} /> {t("prev")}
          </button>
          <span className="px-2 text-sm text-slate-600 dark:text-slate-300">{t("page")} {safePage} / {totalPages}</span>
          <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={safePage === totalPages} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800">
            {t("next")} <ChevronRight size={15} />
          </button>
        </div>
      </div>

      <Modal open={!!viewTx} onClose={() => setViewTx(null)} title={t("transactions")} subtitle={viewTx?.orderId}>
        {viewTx && (
          <div className="grid gap-4 text-sm sm:grid-cols-2">
            {[
              [t("orderId"), viewTx.orderId],
              [t("orderDateTime"), formatDateTime(viewTx.orderDateTime)],
              [t("cardNumber"), viewTx.cardNumber],
              [t("supplier"), viewTx.supplierName],
              [t("purchaseL"), formatLiters(viewTx.liters)],
              [t("unitPrice"), formatCurrency(viewTx.unitPrice)],
              [t("totalPrice"), formatCurrency(viewTx.totalPrice)],
              [t("driver"), viewTx.driverName],
              [t("carName"), viewTx.carName],
              [t("plateNumber"), viewTx.plateNumber],
              [t("createdBy"), viewTx.createdByName],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl bg-slate-50 px-4 py-3 dark:bg-slate-800">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400 dark:text-slate-500">{label}</p>
                <p className="mt-1 font-medium text-slate-900 dark:text-slate-100">{value}</p>
              </div>
            ))}
          </div>
        )}
      </Modal>

      <Modal open={!!editTx} onClose={() => setEditTx(null)} title={t("edit")} subtitle={editTx?.orderId}>
        {editTx && (
          <form onSubmit={onSaveEdit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label={t("cardNumber")} name="cardNumber" defaultValue={editTx.cardNumber} required />
              <Input label={t("supplier")} name="supplierName" defaultValue={editTx.supplierName} required />
              <Input label={t("driverName")} name="driverName" defaultValue={editTx.driverName} required />
              <Input label={t("carName")} name="carName" defaultValue={editTx.carName} required />
              <Input label={t("plateNumber")} name="plateNumber" defaultValue={editTx.plateNumber} required />
              <Input label={t("purchaseL")} name="liters" type="number" step="0.01" min="0" defaultValue={editTx.liters} required />
              <Input label={t("unitPrice")} name="unitPrice" type="number" step="0.01" min="0" defaultValue={editTx.unitPrice} required />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setEditTx(null)}>{t("cancel")}</Button>
              <Button type="submit">{t("save")}</Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={() => {
          if (deleteId) deleteTransaction(deleteId);
          setDeleteId(null);
        }}
        title={t("confirmDeleteTitle")}
        message={`${t("confirmDeleteTxMsg")} ${t("irreversible")}`}
        confirmLabel={t("delete")}
        cancelLabel={t("cancel")}
      />
    </section>
  );
}
