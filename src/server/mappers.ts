import "server-only";

import type { SessionUser } from "./auth/session";

export function toAppRole(role: "ADMIN" | "USER"): "admin" | "user" {
  return role === "ADMIN" ? "admin" : "user";
}

export function toDbRole(role: "admin" | "user"): "ADMIN" | "USER" {
  return role === "admin" ? "ADMIN" : "USER";
}

export function toAppStatus(status: "PENDING" | "ACTIVE" | "DISABLED"): "invited" | "active" | "disabled" {
  switch (status) {
    case "PENDING":
      return "invited";
    case "ACTIVE":
      return "active";
    case "DISABLED":
      return "disabled";
  }
}

export function toAppProvider(provider: "CREDENTIALS" | "GOOGLE"): "credentials" | "google" {
  return provider === "GOOGLE" ? "google" : "credentials";
}

export function toPublicUser(user: SessionUser) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: toAppRole(user.role),
    status: toAppStatus(user.status),
    provider: toAppProvider(user.provider),
    avatarUrl: user.imageUrl ?? undefined,
  };
}

export function toPublicUserRow(row: {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "USER";
  status: "PENDING" | "ACTIVE" | "DISABLED";
  provider: "CREDENTIALS" | "GOOGLE";
  imageUrl: string | null;
}) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: toAppRole(row.role),
    status: toAppStatus(row.status),
    provider: toAppProvider(row.provider),
    avatarUrl: row.imageUrl ?? undefined,
  };
}

export function decimalToNumber(value: string | number | null | undefined): number {
  if (value === null || value === undefined) return 0;
  return Number(value);
}
