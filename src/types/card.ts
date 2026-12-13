export interface FuelCard {
  id: string;
  cardNumber: string;
  supplierCompany: string;
  balance: number;
  currency: string;
  colorCode: string;
  status: "active" | "inactive";
  createdAt: string;
}

export interface FuelPrice {
  id: string;
  fuelType: string;
  label: string;
  unitPrice: number; // per liter
  updatedAt: string;
  updatedBy: string;
}
