"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { CardAssignment } from "@/types/assignment";
import type { AuthSession, User } from "@/types/auth";
import type { FuelCard, FuelPrice } from "@/types/card";
import type { Driver, Vehicle } from "@/types/fleet";
import type { Transaction } from "@/types/transaction";
import { demoLoginAction, getBootstrapAction, loginAction, logoutAction, registerAction, forgotPasswordAction } from "@/server/actions/auth";
import { addCardAction, adjustCardBalanceAction, deleteCardAction } from "@/server/actions/cards";
import { addDriverAction, addVehicleAction, deleteDriverAction, deleteVehicleAction } from "@/server/actions/fleet";
import { assignCardAction, deleteAssignmentAction } from "@/server/actions/assignments";
import { addTransactionAction, deleteTransactionAction, updateTransactionAction } from "@/server/actions/transactions";
import { updateFuelPriceAction } from "@/server/actions/fuel-price";
import { updateProfileAction } from "@/server/actions/profile";
import { approveUserAction, disableUserAction, enableUserAction, inviteUserAction, removeUserAction } from "@/server/actions/users";

type AuthResult = { ok: true; message?: string } | { ok: false; error: string };

type Workspace = {
  cards: FuelCard[];
  transactions: Transaction[];
  assignments: CardAssignment[];
  fuelPrices: FuelPrice[];
  drivers: Driver[];
  vehicles: Vehicle[];
  users: User[];
};

const emptyWorkspace: Workspace = {
  cards: [],
  transactions: [],
  assignments: [],
  fuelPrices: [],
  drivers: [],
  vehicles: [],
  users: [],
};

export type OrgInfo = {
  name: string;
  isDemo: boolean;
  subscriptionStatus: "TRIALING" | "ACTIVE" | "PAST_DUE" | "CANCELED";
  trialEndsAt: string | null;
};

interface StoreContextValue {
  hydrated: boolean;
  session: AuthSession | null;
  org: OrgInfo | null;
  users: User[];
  login: (email: string, password: string) => Promise<AuthResult>;
  loginWithGoogle: (email?: string) => Promise<AuthResult>;
  loginDemo: () => Promise<AuthResult>;
  register: (input: { name: string; email: string; password: string }) => Promise<AuthResult>;
  forgotPassword: (email: string) => Promise<AuthResult>;
  logout: () => Promise<void>;
  updateProfile: (input: { name: string; email: string; currentPassword?: string; newPassword?: string }) => Promise<AuthResult>;
  inviteUser: (input: { name: string; email: string }) => Promise<AuthResult>;
  enableUser: (userId: string) => Promise<AuthResult>;
  disableUser: (userId: string) => Promise<AuthResult>;
  removeUser: (userId: string) => Promise<AuthResult>;
  // compat aliases
  approveUser: (userId: string) => Promise<void>;
  rejectUser: (userId: string) => Promise<void>;

  cards: FuelCard[];
  transactions: Transaction[];
  assignments: CardAssignment[];
  fuelPrices: FuelPrice[];
  drivers: Driver[];
  vehicles: Vehicle[];

  addTransaction: (input: { cardId: string; driverId: string; vehicleId: string; liters: number; unitPrice: number; orderDateTime?: string }) => Promise<AuthResult>;
  updateTransaction: (id: string, patch: { cardId?: string; driverId?: string; vehicleId?: string; liters?: number; unitPrice?: number; orderDateTime?: string }) => Promise<AuthResult>;
  deleteTransaction: (id: string) => Promise<AuthResult>;

  addCard: (input: { cardNumber: string; supplierCompany: string; balance: number; colorCode: string }) => Promise<AuthResult>;
  deleteCard: (id: string) => Promise<AuthResult>;
  adjustCardBalance: (cardId: string, newBalance: number) => Promise<AuthResult>;

  assignCard: (input: { cardId: string; driverId: string; vehicleId: string }) => Promise<AuthResult>;
  deleteAssignment: (id: string) => Promise<AuthResult>;

  updateFuelPrice: (unitPrice: number) => Promise<AuthResult>;

  addDriver: (input: { name: string; phone?: string }) => Promise<AuthResult>;
  deleteDriver: (id: string) => Promise<AuthResult>;
  addVehicle: (input: { carName: string; plateNumber: string }) => Promise<AuthResult>;
  deleteVehicle: (id: string) => Promise<AuthResult>;
  refresh: () => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [org, setOrg] = useState<OrgInfo | null>(null);
  const [workspace, setWorkspace] = useState<Workspace>(emptyWorkspace);

  const applyBootstrap = useCallback((data: Awaited<ReturnType<typeof getBootstrapAction>>) => {
    setSession(data.session as AuthSession | null);
    setWorkspace((data.workspace as Workspace | null) ?? emptyWorkspace);
    setOrg((data.org as OrgInfo | null) ?? null);
  }, []);

  const refresh = useCallback(async () => {
    const data = await getBootstrapAction();
    applyBootstrap(data);
  }, [applyBootstrap]);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const data = await getBootstrapAction();
        if (!alive) return;
        applyBootstrap(data);
      } finally {
        if (alive) setHydrated(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, [applyBootstrap]);

  const run = useCallback(
    async <T extends { ok: boolean }>(fn: () => Promise<T>, opts?: { refresh?: boolean }): Promise<T> => {
      const res = await fn();
      if (opts?.refresh !== false && res.ok) {
        await refresh();
      }
      return res;
    },
    [refresh],
  );

  const login = useCallback(async (email: string, password: string) => {
    const res = await loginAction({ email, password });
    if (res.ok) await refresh();
    return res;
  }, [refresh]);

  const loginWithGoogle = useCallback(async () => {
    window.location.href = "/api/auth/google";
    return { ok: true as const };
  }, []);

  const loginDemo = useCallback(async () => {
    const res = await demoLoginAction();
    if (res.ok) await refresh();
    return res;
  }, [refresh]);

  const register = useCallback(async (input: { name: string; email: string; password: string }) => {
    const res = await registerAction(input);
    if (res.ok) await refresh();
    return res;
  }, [refresh]);

  const forgotPassword = useCallback(async (email: string) => {
    return forgotPasswordAction({ email });
  }, []);

  const logout = useCallback(async () => {
    await logoutAction();
    setSession(null);
    setOrg(null);
    setWorkspace(emptyWorkspace);
  }, []);

  const updateProfile = useCallback(async (input: { name: string; email: string; currentPassword?: string; newPassword?: string }) => {
    const res = await updateProfileAction(input);
    if (res.ok) await refresh();
    return res;
  }, [refresh]);

  const value = useMemo<StoreContextValue>(
    () => ({
      hydrated,
      session,
      org,
      users: workspace.users,
      login,
      loginWithGoogle,
      loginDemo,
      register,
      forgotPassword,
      logout,
      updateProfile,
      inviteUser: (input) => run(() => inviteUserAction(input)),
      enableUser: (userId) => run(() => enableUserAction(userId)),
      disableUser: (userId) => run(() => disableUserAction(userId)),
      removeUser: (userId) => run(() => removeUserAction(userId)),
      approveUser: async (userId) => { await run(() => approveUserAction(userId)); },
      rejectUser: async (userId) => { await run(() => removeUserAction(userId)); },

      cards: workspace.cards,
      transactions: workspace.transactions,
      assignments: workspace.assignments,
      fuelPrices: workspace.fuelPrices,
      drivers: workspace.drivers,
      vehicles: workspace.vehicles,

      addTransaction: (input) => run(() => addTransactionAction(input)),
      updateTransaction: (id, patch) => run(() => updateTransactionAction(id, patch)),
      deleteTransaction: (id) => run(() => deleteTransactionAction(id)),

      addCard: (input) => run(() => addCardAction(input)),
      deleteCard: (id) => run(() => deleteCardAction(id)),
      adjustCardBalance: (cardId, newBalance) => run(() => adjustCardBalanceAction(cardId, newBalance)),

      assignCard: (input) => run(() => assignCardAction(input)),
      deleteAssignment: (id) => run(() => deleteAssignmentAction(id)),

      updateFuelPrice: (unitPrice) => run(() => updateFuelPriceAction(unitPrice)),

      addDriver: (input) => run(() => addDriverAction(input)),
      deleteDriver: (id) => run(() => deleteDriverAction(id)),
      addVehicle: (input) => run(() => addVehicleAction(input)),
      deleteVehicle: (id) => run(() => deleteVehicleAction(id)),
      refresh,
    }),
    [hydrated, session, org, workspace, login, loginWithGoogle, loginDemo, register, forgotPassword, logout, updateProfile, run, refresh],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used within StoreProvider");
  return ctx;
}
