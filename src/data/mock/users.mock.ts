import type { User } from "@/types/auth";

export const mockUsers: User[] = [
  {
    id: "u-admin-1",
    name: "Amina Hassan",
    email: "admin@fuelcard.demo",
    password: "Admin@123",
    role: "admin",
    status: "active",
    provider: "credentials",
    avatarUrl: "",
  },
  {
    id: "u-user-1",
    name: "Omar Khalid",
    email: "omar@fuelcard.demo",
    password: "User@123",
    role: "user",
    status: "active",
    provider: "credentials",
    avatarUrl: "",
  },
  {
    id: "u-user-2",
    name: "Sara Ali",
    email: "sara@fuelcard.demo",
    password: "User@123",
    role: "user",
    status: "invited",
    provider: "credentials",
    avatarUrl: "",
  },
  {
    id: "u-user-3",
    name: "Yusuf Noor",
    email: "yusuf@fuelcard.demo",
    password: "User@123",
    role: "user",
    status: "active",
    provider: "google",
    avatarUrl: "",
  },
];
