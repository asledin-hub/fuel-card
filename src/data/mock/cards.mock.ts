import type { FuelCard, FuelPrice } from "@/types/card";

export const mockCards: FuelCard[] = [
  {
    id: "card-1",
    cardNumber: "FC-1001-8842",
    supplierCompany: "Nile Petroleum",
    balance: 4250.0,
    currency: "USD",
    colorCode: "#0f766e",
    status: "active",
    createdAt: "2026-11-01T08:00:00Z",
  },
  {
    id: "card-2",
    cardNumber: "FC-1002-3351",
    supplierCompany: "Sahara Energy",
    balance: 1875.5,
    currency: "USD",
    colorCode: "#1d4ed8",
    status: "active",
    createdAt: "2026-11-05T08:00:00Z",
  },
  {
    id: "card-3",
    cardNumber: "FC-1003-7719",
    supplierCompany: "Red Sea Fuels",
    balance: 960.0,
    currency: "USD",
    colorCode: "#c2410c",
    status: "active",
    createdAt: "2026-11-10T08:00:00Z",
  },
  {
    id: "card-4",
    cardNumber: "FC-1004-2208",
    supplierCompany: "Oasis Oil",
    balance: 3120.75,
    currency: "USD",
    colorCode: "#7c3aed",
    status: "active",
    createdAt: "2026-11-15T08:00:00Z",
  },
];

export const mockFuelPrices: FuelPrice[] = [
  {
    id: "price-1",
    label: "Default Diesel Price",
    unitPrice: 1.25,
    updatedAt: "2026-12-01T09:00:00Z",
    updatedBy: "Amina Hassan",
  },
];
