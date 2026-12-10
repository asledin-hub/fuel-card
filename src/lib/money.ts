export function toCents(value: number): number {
  return Math.round(value * 100);
}

export function fromCents(cents: number): number {
  return Math.round(cents) / 100;
}

export function centsToDecimalString(cents: number): string {
  return (cents / 100).toFixed(2);
}

export function decimalStringToCents(value: string | number): number {
  const n = typeof value === "number" ? value : Number(value);
  return Math.round(n * 100);
}

export function multiplyToCents(unitPrice: number, liters: number): number {
  // both treated as decimal(2/4) in UI but money is settled in cents
  return Math.round(Number(unitPrice) * Number(liters) * 100);
}

export function formatMoneyInput(value: number): number {
  return fromCents(toCents(value));
}
