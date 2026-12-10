import type { User, UserRole } from "@/types/auth";

export function canManageCards(role: UserRole) {
  return role === "admin";
}
export function canManagePrices(role: UserRole) {
  return role === "admin";
}
export function canDeleteTransaction(role: UserRole) {
  return role === "admin";
}
export function canEditTransaction(role: UserRole) {
  return role === "admin";
}
export function canEnterData(role: UserRole) {
  return role === "admin" || role === "user";
}
export function canPrintReport(role: UserRole) {
  return role === "admin" || role === "user";
}
export function displayName(user: Pick<User, "name" | "email">) {
  return user.name || user.email;
}
