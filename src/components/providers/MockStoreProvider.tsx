"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { mockAssignments, mockCards, mockDrivers, mockFuelPrices, mockTransactions, mockUsers, mockVehicles } from "@/data";
import type { CardAssignment } from "@/types/assignment";
import type { AuthSession, User } from "@/types/auth";
import type { FuelCard, FuelPrice } from "@/types/card";
import type { Driver, Vehicle } from "@/types/fleet";
import type { Transaction } from "@/types/transaction";
import { makeId, makeOrderId, nowIso } from "@/lib/format";

type AuthResult = { ok: true; message?: string } | { ok: false; error: string };

interface StoreContextValue {
  // auth
  hydrated: boolean;
  session: AuthSession | null;
  users: User[];
  login: (email: string, password: string) => AuthResult;
  loginWithGoogle: (email?: string) => AuthResult;
  register: (input: { name: string; email: string; password: string }) => AuthResult;
  forgotPassword: (email: string) => AuthResult;
  logout: () => void;
  updateProfile: (input: { name: string; email: string; currentPassword?: string; newPassword?: string }) => AuthResult;
  approveUser: (userId: string) => void;
  rejectUser: (userId: string) => void;

  // data
  cards: FuelCard[];
  transactions: Transaction[];
  assignments: CardAssignment[];
  fuelPrices: FuelPrice[];
  drivers: Driver[];
  vehicles: Vehicle[];

  // actions
  addTransaction: (input: Omit<Transaction, "id" | "orderId" | "orderDateTime" | "totalPrice" | "createdByUserId" | "createdByName"> & { orderDateTime?: string }) => { ok: true } | { ok: false; error: string };
  updateTransaction: (id: string, patch: Partial<Omit<Transaction, "id" | "orderId" | "createdByUserId" | "createdByName">>) => void;
  deleteTransaction: (id: string) => void;

  addCard: (input: { cardNumber: string; supplierCompany: string; balance: number; colorCode: string }) => { ok: true } | { ok: false; error: string };
  deleteCard: (id: string) => void;
  adjustCardBalance: (cardId: string, newBalance: number) => void;

  assignCard: (input: { cardNumber: string; driverName: string; carName: string; plateNumber: string }) => { ok: true } | { ok: false; error: string };
  deleteAssignment: (id: string) => void;

  updateFuelPrice: (unitPrice: number) => void;

  addDriver: (input: { name: string; phone?: string }) => { ok: true } | { ok: false; error: string };
  deleteDriver: (id: string) => void;
  addVehicle: (input: { carName: string; plateNumber: string }) => { ok: true } | { ok: false; error: string };
  deleteVehicle: (id: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function safeUser(user: User): Omit<User, "password"> {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { password, ...rest } = user;
  return rest;
}

export function MockStoreProvider({ children }: { children: React.ReactNode }) {
  const STORAGE_KEY = "fuelcard_mock_v1";
  const [hydrated, setHydrated] = useState(false);
  const [users, setUsers] = useState<User[]>(mockUsers);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [cards, setCards] = useState<FuelCard[]>(mockCards);
  const [transactions, setTransactions] = useState<Transaction[]>(mockTransactions);
  const [assignments, setAssignments] = useState<CardAssignment[]>(mockAssignments);
  const [fuelPrices, setFuelPrices] = useState<FuelPrice[]>(mockFuelPrices);
  const [drivers, setDrivers] = useState<Driver[]>(mockDrivers);
  const [vehicles, setVehicles] = useState<Vehicle[]>(mockVehicles);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        // Hydrate persisted mock data once after mount; SSR renders defaults.
        /* eslint-disable react-hooks/set-state-in-effect */
        if (parsed.users) setUsers(parsed.users);
        if (parsed.session !== undefined) setSession(parsed.session);
        if (parsed.cards) setCards(parsed.cards);
        if (parsed.transactions) setTransactions(parsed.transactions);
        if (parsed.assignments) setAssignments(parsed.assignments);
        if (parsed.fuelPrices) setFuelPrices(parsed.fuelPrices);
        if (parsed.drivers) setDrivers(parsed.drivers);
        if (parsed.vehicles) setVehicles(parsed.vehicles);
        /* eslint-enable react-hooks/set-state-in-effect */
      }
    } catch {}
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ users, session, cards, transactions, assignments, fuelPrices, drivers, vehicles })
    );
  }, [hydrated, users, session, cards, transactions, assignments, fuelPrices, drivers, vehicles]);

  const login = (email: string, password: string): AuthResult => {
    const user = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (!user) return { ok: false, error: "err_no_account" };
    if (user.status === "disabled") return { ok: false, error: "err_disabled" };
    if (user.status === "invited") return { ok: false, error: "err_pending_approval" };
    if (user.provider === "google" && !user.password) return { ok: false, error: "err_use_google" };
    if (user.password !== password) return { ok: false, error: "err_incorrect_password" };
    setSession({ user: safeUser(user) });
    return { ok: true };
  };

  const loginWithGoogle = (email?: string): AuthResult => {
    // Phase 1 mock: if email provided, use matching invited/active user; else use demo google user.
    const targetEmail = (email || "yusuf@fuelcard.demo").toLowerCase();
    const existing = users.find((u) => u.email.toLowerCase() === targetEmail);
    if (existing) {
      if (existing.status === "disabled") return { ok: false, error: "err_disabled" };
      const activated: User = { ...existing, status: "active", provider: "google" };
      setUsers((prev) => prev.map((u) => (u.id === existing.id ? activated : u)));
      setSession({ user: safeUser(activated) });
      return { ok: true };
    }
    // If admin pre-approved by adding email as invited user, they'd be found above.
    return { ok: false, error: "err_google_not_authorized" };
  };

  const register = (input: { name: string; email: string; password: string }): AuthResult => {
    const email = input.email.toLowerCase();
    const existing = users.find((u) => u.email.toLowerCase() === email);
    if (existing) {
      if (existing.status === "disabled") return { ok: false, error: "err_disabled" };
      if (existing.status === "active") return { ok: false, error: "err_account_exists" };
      // Already pending approval
      return { ok: false, error: "err_already_pending" };
    }
    // New registration goes to admin for approval (Phase 1 mock: stored as invited/pending).
    const newUser: User = {
      id: makeId("u"),
      name: input.name,
      email,
      password: input.password,
      role: "user",
      status: "invited",
      provider: "credentials",
    };
    setUsers((prev) => [...prev, newUser]);
    return { ok: true, message: "msg_registration_sent" };
  };

  const forgotPassword = (email: string): AuthResult => {
    const user = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (!user) return { ok: false, error: "err_no_account" };
    // mock: pretend sent
    return { ok: true };
  };

  const logout = () => setSession(null);

  const approveUser = (userId: string) => {
    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, status: "active" } : u)));
  };

  const rejectUser = (userId: string) => {
    setUsers((prev) => prev.filter((u) => u.id !== userId));
  };

  const updateProfile: StoreContextValue["updateProfile"] = (input) => {
    if (!session) return { ok: false, error: "err_not_signed_in" };
    const name = input.name.trim();
    const email = input.email.trim().toLowerCase();
    if (!name || !email) return { ok: false, error: "err_name_email_required" };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "err_invalid_email" };
    const emailTaken = users.some((u) => u.id !== session.user.id && u.email.toLowerCase() === email);
    if (emailTaken) return { ok: false, error: "err_email_in_use" };

    const current = users.find((u) => u.id === session.user.id);
    if (!current) return { ok: false, error: "err_user_not_found" };

    let nextPassword = current.password;
    if (input.newPassword) {
      if (!input.currentPassword) return { ok: false, error: "err_current_password_required" };
      if (current.password !== input.currentPassword) return { ok: false, error: "err_current_password_incorrect" };
      if (input.newPassword.length < 6) return { ok: false, error: "err_password_min" };
      nextPassword = input.newPassword;
    }

    const updated: User = { ...current, name, email, password: nextPassword };
    setUsers((prev) => prev.map((u) => (u.id === current.id ? updated : u)));
    setSession({ user: safeUser(updated) });
    return { ok: true, message: "msg_profile_updated" };
  };

  const addTransaction: StoreContextValue["addTransaction"] = (input) => {
    if (!session) return { ok: false, error: "err_not_signed_in" };
    const card = cards.find((c) => c.id === input.cardId);
    if (!card) return { ok: false, error: "err_card_not_found" };
    const totalPrice = Number((input.liters * input.unitPrice).toFixed(2));
    if (card.balance < totalPrice) return { ok: false, error: "err_insufficient_balance" };
    const tx: Transaction = {
      id: makeId("tx"),
      orderId: makeOrderId(),
      orderDateTime: input.orderDateTime || nowIso(),
      cardId: input.cardId,
      cardNumber: input.cardNumber,
      supplierName: input.supplierName,
      liters: input.liters,
      unitPrice: input.unitPrice,
      totalPrice,
      driverName: input.driverName,
      carName: input.carName,
      plateNumber: input.plateNumber,
      createdByUserId: session.user.id,
      createdByName: session.user.name,
    };
    setTransactions((prev) => [tx, ...prev]);
    setCards((prev) => prev.map((c) => (c.id === card.id ? { ...c, balance: Number((c.balance - totalPrice).toFixed(2)) } : c)));
    return { ok: true };
  };

  const updateTransaction = (id: string, patch: Partial<Omit<Transaction, "id" | "orderId" | "createdByUserId" | "createdByName">>) => {
    setTransactions((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const next = { ...t, ...patch };
        if (patch.liters !== undefined || patch.unitPrice !== undefined) {
          next.totalPrice = Number((next.liters * next.unitPrice).toFixed(2));
        }
        return next;
      }),
    );
  };

  const deleteTransaction = (id: string) => {
    setTransactions((prev) => prev.filter((t) => t.id !== id));
  };

  const addCard: StoreContextValue["addCard"] = (input) => {
    if (cards.some((c) => c.cardNumber.toLowerCase() === input.cardNumber.toLowerCase())) {
      return { ok: false, error: "err_card_exists" };
    }
    const card: FuelCard = {
      id: makeId("card"),
      cardNumber: input.cardNumber.trim(),
      supplierCompany: input.supplierCompany.trim(),
      balance: Number(input.balance),
      currency: "USD",
      colorCode: input.colorCode,
      status: "active",
      createdAt: nowIso(),
    };
    setCards((prev) => [card, ...prev]);
    return { ok: true };
  };

  const deleteCard = (id: string) => {
    setCards((prev) => prev.filter((c) => c.id !== id));
  };

  const adjustCardBalance = (cardId: string, newBalance: number) => {
    setCards((prev) => prev.map((c) => (c.id === cardId ? { ...c, balance: Number(newBalance.toFixed(2)) } : c)));
  };

  const assignCard: StoreContextValue["assignCard"] = (input) => {
    if (!session) return { ok: false, error: "err_not_signed_in" };
    if (!input.cardNumber.trim() || !input.driverName.trim() || !input.carName.trim() || !input.plateNumber.trim()) {
      return { ok: false, error: "err_assign_required" };
    }
    const assignment: CardAssignment = {
      id: makeId("as"),
      cardNumber: input.cardNumber.trim(),
      driverName: input.driverName.trim(),
      carName: input.carName.trim(),
      plateNumber: input.plateNumber.trim(),
      assignedAt: nowIso(), // system-recorded
      assignedBy: session.user.name,
    };
    setAssignments((prev) => [assignment, ...prev]);
    return { ok: true };
  };

  const updateFuelPrice = (unitPrice: number) => {
    if (!session) return;
    setFuelPrices((prev) => {
      if (prev.length === 0) {
        return [{ id: makeId("price"), label: "Default Diesel Price", unitPrice, updatedAt: nowIso(), updatedBy: session.user.name }];
      }
      return prev.map((p, i) => (i === 0 ? { ...p, unitPrice, updatedAt: nowIso(), updatedBy: session.user.name } : p));
    });
  };

  const addDriver: StoreContextValue["addDriver"] = (input) => {
    const name = input.name.trim();
    if (!name) return { ok: false, error: "err_driver_required" };
    if (drivers.some((d) => d.name.toLowerCase() === name.toLowerCase())) return { ok: false, error: "err_driver_exists" };
    setDrivers((prev) => [...prev, { id: makeId("drv"), name, phone: input.phone?.trim() || "" }]);
    return { ok: true };
  };

  const deleteAssignment = (id: string) => setAssignments((prev) => prev.filter((a) => a.id !== id));
  const deleteDriver = (id: string) => setDrivers((prev) => prev.filter((d) => d.id !== id));

  const addVehicle: StoreContextValue["addVehicle"] = (input) => {
    const carName = input.carName.trim();
    const plateNumber = input.plateNumber.trim();
    if (!carName || !plateNumber) return { ok: false, error: "err_vehicle_required" };
    if (vehicles.some((v) => v.plateNumber.toLowerCase() === plateNumber.toLowerCase())) return { ok: false, error: "err_plate_exists" };
    setVehicles((prev) => [...prev, { id: makeId("veh"), carName, plateNumber }]);
    return { ok: true };
  };

  const deleteVehicle = (id: string) => setVehicles((prev) => prev.filter((v) => v.id !== id));

  const value = useMemo<StoreContextValue>(
    () => ({
      hydrated, session, users, login, loginWithGoogle, register, forgotPassword, logout, updateProfile, approveUser, rejectUser,
      cards, transactions, assignments, fuelPrices, drivers, vehicles,
      addTransaction, updateTransaction, deleteTransaction,
      addCard, deleteCard, adjustCardBalance,
      assignCard, deleteAssignment, updateFuelPrice,
      addDriver, deleteDriver, addVehicle, deleteVehicle,
    }),
    // Actions are recreated each render; every state they read is listed below,
    // so the provider value still updates whenever state changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [hydrated, session, users, cards, transactions, assignments, fuelPrices, drivers, vehicles],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used within MockStoreProvider");
  return ctx;
}
