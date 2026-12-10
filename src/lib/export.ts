import { formatDateTime } from "./format";
import type { Transaction } from "@/types/transaction";

export interface ExportLabels {
  orderId: string;
  orderDateTime: string;
  cardNumber: string;
  supplier: string;
  purchaseL: string;
  unitPrice: string;
  totalPrice: string;
  driver: string;
  carName: string;
  plateNumber: string;
  createdBy: string;
}

export type ExportRow = Record<string, string | number>;

export function buildTransactionRows(transactions: Transaction[], labels: ExportLabels): ExportRow[] {
  return transactions.map((tx) => ({
    [labels.orderId]: tx.orderId,
    [labels.orderDateTime]: formatDateTime(tx.orderDateTime),
    [labels.cardNumber]: tx.cardNumber,
    [labels.supplier]: tx.supplierName,
    [labels.purchaseL]: tx.liters,
    [labels.unitPrice]: tx.unitPrice,
    [labels.totalPrice]: tx.totalPrice,
    [labels.driver]: tx.driverName,
    [labels.carName]: tx.carName,
    [labels.plateNumber]: tx.plateNumber,
    [labels.createdBy]: tx.createdByName,
  }));
}

function fileDate() {
  return new Date().toISOString().slice(0, 10);
}

export function exportFileName(ext: "xlsx" | "csv") {
  return `fuel-transactions-${fileDate()}.${ext}`;
}

async function toWorksheet(rows: ExportRow[]) {
  const XLSX = await import("xlsx");
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const keys = rows.length > 0 ? Object.keys(rows[0]) : [];
  worksheet["!cols"] = keys.map((key) => ({
    wch: Math.max(
      key.length + 2,
      ...rows.map((row) => String(row[key] ?? "").length + 2),
    ),
  }));
  return { XLSX, worksheet };
}

export async function exportTransactionsExcel(rows: ExportRow[], sheetName: string) {
  const { XLSX, worksheet } = await toWorksheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
  XLSX.writeFile(workbook, exportFileName("xlsx"));
}

export async function exportTransactionsCsv(rows: ExportRow[]) {
  const { XLSX, worksheet } = await toWorksheet(rows);
  const csv = XLSX.utils.sheet_to_csv(worksheet);
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = exportFileName("csv");
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
