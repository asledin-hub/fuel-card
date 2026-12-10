export type UserRole = "admin" | "user";
export type UserStatus = "invited" | "active" | "disabled";
export type AuthProvider = "credentials" | "google";

export interface User {
  id: string;
  name: string;
  email: string;
  password?: string; // mock-only
  role: UserRole;
  status: UserStatus;
  provider: AuthProvider;
  avatarUrl?: string;
}

export interface AuthSession {
  user: Omit<User, "password">;
}
