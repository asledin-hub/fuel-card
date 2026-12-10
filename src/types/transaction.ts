export interface Transaction {
  id: string;
  orderId: string;
  orderDateTime: string; // ISO
  cardId: string;
  cardNumber: string;
  supplierName: string;
  liters: number;
  unitPrice: number;
  totalPrice: number;
  driverName: string;
  carName: string;
  plateNumber: string;
  createdByUserId: string;
  createdByName: string;
}
