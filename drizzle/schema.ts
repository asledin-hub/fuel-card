import { relations } from "drizzle-orm";
import { sql } from "drizzle-orm";
import { boolean, index, foreignKey, uniqueIndex } from "drizzle-orm/pg-core";
import { pgEnum, uuid, varchar, text, integer, timestamp, decimal, pgTable } from "drizzle-orm/pg-core";

// Enums (Postgres enum types).

export const Role = pgEnum("Role", ["USER", "ADMIN"]);
export const UserStatus = pgEnum("UserStatus", ["PENDING", "ACTIVE", "DISABLED"]);
export const Provider = pgEnum("Provider", ["CREDENTIALS", "GOOGLE"]);
export const CardStatus = pgEnum("CardStatus", ["ACTIVE", "INACTIVE"]);
export const SubscriptionStatus = pgEnum("SubscriptionStatus", ["TRIALING", "ACTIVE", "PAST_DUE", "CANCELED"]);

export const organization = pgTable(
  "Organization",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 160 }).notNull(),
    isDemo: boolean("isDemo").notNull().default(false),
    trialEndsAt: timestamp("trialEndsAt", { mode: "date", withTimezone: true, precision: 6 }),
    subscriptionStatus: SubscriptionStatus("subscriptionStatus").notNull().default("TRIALING"),
    currentPeriodEnd: timestamp("currentPeriodEnd", { mode: "date", withTimezone: true, precision: 6 }),
    stripeCustomerId: text("stripeCustomerId"),
    stripeSubscriptionId: text("stripeSubscriptionId"),
    createdAt: timestamp("createdAt", { mode: "date", withTimezone: true, precision: 6 }).notNull().default(sql`now()`),
    updatedAt: timestamp("updatedAt", { mode: "date", withTimezone: true, precision: 6 })
      .notNull()
      .default(sql`now()`)
      .$onUpdate(() => sql`now()`),
  },
  () => [],
);

export const user = pgTable(
  "User",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: uuid("organizationId").notNull(),
    name: text("name").notNull(),
    email: varchar("email", { length: 320 }).notNull().unique(),
    passwordHash: text("passwordHash"),
    role: Role("role").notNull().default("USER"),
    status: UserStatus("status").notNull().default("PENDING"),
    provider: Provider("provider").notNull().default("CREDENTIALS"),
    imageUrl: text("imageUrl"),
    createdAt: timestamp("createdAt", { mode: "date", withTimezone: true, precision: 6 }).notNull().default(sql`now()`),
    updatedAt: timestamp("updatedAt", { mode: "date", withTimezone: true, precision: 6 })
      .notNull()
      .default(sql`now()`)
      .$onUpdate(() => sql`now()`),
  },
  (t) => [
    index("User_organizationId_idx").on(t.organizationId),
    foreignKey({
      name: "User_organizationId_fkey",
      columns: [t.organizationId],
      foreignColumns: [organization.id],
    }).onDelete("cascade"),
  ],
);

export const account = pgTable(
  "Account",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("userId").notNull(),
    type: text("type").notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("providerAccountId").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token: text("token"),
    refresh_token_expires_at: integer("refresh_token_expires_at"),
  },
  (t) => [
    foreignKey({
      name: "Account_userId_fkey",
      columns: [t.userId],
      foreignColumns: [user.id],
    }).onDelete("cascade"),
  ],
);

export const session = pgTable(
  "Session",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sessionToken: varchar("sessionToken", { length: 256 }).notNull().unique(),
    userId: uuid("userId").notNull(),
    expires: timestamp("expires", { mode: "date", withTimezone: true, precision: 6 }).notNull(),
  },
  (t) => [
    foreignKey({
      name: "Session_userId_fkey",
      columns: [t.userId],
      foreignColumns: [user.id],
    }).onDelete("cascade"),
  ],
);

export const verificationToken = pgTable(
  "VerificationToken",
  {
    identifier: text("identifier").notNull().unique(),
    token: text("token").notNull().unique(),
    expires: timestamp("expires", { mode: "date", withTimezone: true, precision: 6 }).notNull(),
    type: text("type"),
    userId: uuid("userId"),
  },
  (t) => [
    foreignKey({
      name: "VerificationToken_userId_fkey",
      columns: [t.userId],
      foreignColumns: [user.id],
    }).onDelete("cascade"),
  ],
);

export const passwordResetToken = pgTable(
  "PasswordResetToken",
  {
    identifier: text("identifier").notNull().unique(),
    token: text("token").notNull().unique(),
    expires: timestamp("expires", { mode: "date", withTimezone: true, precision: 6 }).notNull(),
    userId: uuid("userId").notNull(),
  },
  (t) => [
    foreignKey({
      name: "PasswordResetToken_userId_fkey",
      columns: [t.userId],
      foreignColumns: [user.id],
    }).onDelete("cascade"),
  ],
);

export const fuelCard = pgTable(
  "FuelCard",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: uuid("organizationId").notNull(),
    cardNumber: varchar("cardNumber", { length: 32 }).notNull(),
    supplierCompany: varchar("supplierCompany", { length: 160 }).notNull(),
    balance: decimal("balance", { precision: 12, scale: 2 }).notNull().default("0"),
    colorCode: varchar("colorCode", { length: 8 }),
    status: CardStatus("status").notNull().default("ACTIVE"),
    createdAt: timestamp("createdAt", { mode: "date", withTimezone: true, precision: 6 }).notNull().default(sql`now()`),
  },
  (t) => [
    uniqueIndex("FuelCard_org_cardNumber_key").on(t.organizationId, t.cardNumber),
    index("FuelCard_organizationId_idx").on(t.organizationId),
    foreignKey({
      name: "FuelCard_organizationId_fkey",
      columns: [t.organizationId],
      foreignColumns: [organization.id],
    }).onDelete("cascade"),
  ],
);

export const driver = pgTable(
  "Driver",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: uuid("organizationId").notNull(),
    name: varchar("name", { length: 160 }).notNull(),
    phone: varchar("phone", { length: 160 }),
  },
  (t) => [
    index("Driver_organizationId_idx").on(t.organizationId),
    foreignKey({
      name: "Driver_organizationId_fkey",
      columns: [t.organizationId],
      foreignColumns: [organization.id],
    }).onDelete("cascade"),
  ],
);

export const vehicle = pgTable(
  "Vehicle",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: uuid("organizationId").notNull(),
    carName: varchar("carName", { length: 160 }).notNull(),
    plateNumber: varchar("plateNumber", { length: 16 }).notNull(),
  },
  (t) => [
    uniqueIndex("Vehicle_org_plateNumber_key").on(t.organizationId, t.plateNumber),
    index("Vehicle_organizationId_idx").on(t.organizationId),
    foreignKey({
      name: "Vehicle_organizationId_fkey",
      columns: [t.organizationId],
      foreignColumns: [organization.id],
    }).onDelete("cascade"),
  ],
);

export const cardAssignment = pgTable(
  "CardAssignment",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: uuid("organizationId").notNull(),
    cardId: uuid("cardId").notNull(),
    driverId: uuid("driverId").notNull(),
    vehicleId: uuid("vehicleId").notNull(),
    assignedAt: timestamp("assignedAt", { mode: "date", withTimezone: true, precision: 6 }).notNull().default(sql`now()`),
    assignedByUserId: uuid("assignedByUserId").notNull(),
  },
  (t) => [
    index("CardAssignment_organizationId_idx").on(t.organizationId),
    index("CardAssignment_cardId_idx").on(t.cardId),
    index("CardAssignment_driverId_idx").on(t.driverId),
    index("CardAssignment_vehicleId_idx").on(t.vehicleId),
    foreignKey({
      name: "CardAssignment_organizationId_fkey",
      columns: [t.organizationId],
      foreignColumns: [organization.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "CardAssignment_cardId_fkey",
      columns: [t.cardId],
      foreignColumns: [fuelCard.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "CardAssignment_driverId_fkey",
      columns: [t.driverId],
      foreignColumns: [driver.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "CardAssignment_vehicleId_fkey",
      columns: [t.vehicleId],
      foreignColumns: [vehicle.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "CardAssignment_assignedByUserId_fkey",
      columns: [t.assignedByUserId],
      foreignColumns: [user.id],
    }).onDelete("cascade"),
  ],
);

export const transaction = pgTable(
  "Transaction",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: uuid("organizationId").notNull(),
    orderId: varchar("orderId", { length: 40 }).notNull(),
    orderDateTime: timestamp("orderDateTime", { mode: "date", withTimezone: true, precision: 6 }).notNull(),
    cardId: uuid("cardId").notNull(),
    supplierName: varchar("supplierName", { length: 160 }).notNull(),
    liters: decimal("liters", { precision: 12, scale: 2 }).notNull(),
    unitPrice: decimal("unitPrice", { precision: 12, scale: 4 }).notNull(),
    totalPrice: decimal("totalPrice", { precision: 12, scale: 2 }).notNull(),
    driverId: uuid("driverId").notNull(),
    vehicleId: uuid("vehicleId").notNull(),
    driverName: varchar("driverName", { length: 160 }).notNull(),
    carName: varchar("carName", { length: 160 }).notNull(),
    plateNumber: varchar("plateNumber", { length: 16 }).notNull(),
    createdByUserId: uuid("createdByUserId").notNull(),
    createdAt: timestamp("createdAt", { mode: "date", withTimezone: true, precision: 6 }).notNull().default(sql`now()`),
  },
  (t) => [
    uniqueIndex("Transaction_org_orderId_key").on(t.organizationId, t.orderId),
    index("Transaction_organizationId_idx").on(t.organizationId),
    index("Transaction_orderDateTime_idx").on(t.orderDateTime),
    index("Transaction_cardId_idx").on(t.cardId),
    index("Transaction_driverId_idx").on(t.driverId),
    index("Transaction_plateNumber_idx").on(t.plateNumber),
    foreignKey({
      name: "Transaction_organizationId_fkey",
      columns: [t.organizationId],
      foreignColumns: [organization.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "Transaction_createdByUserId_fkey",
      columns: [t.createdByUserId],
      foreignColumns: [user.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "Transaction_cardId_fkey",
      columns: [t.cardId],
      foreignColumns: [fuelCard.id],
    }).onDelete("restrict"),
    foreignKey({
      name: "Transaction_driverId_fkey",
      columns: [t.driverId],
      foreignColumns: [driver.id],
    }).onDelete("restrict"),
    foreignKey({
      name: "Transaction_vehicleId_fkey",
      columns: [t.vehicleId],
      foreignColumns: [vehicle.id],
    }).onDelete("restrict"),
  ],
);

export const fuelPrice = pgTable(
  "FuelPrice",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: uuid("organizationId").notNull(),
    fuelType: varchar("fuelType", { length: 64 }).notNull().default("Diesel"),
    unitPrice: decimal("unitPrice", { precision: 12, scale: 4 }).notNull(),
    effectiveFrom: timestamp("effectiveFrom", { mode: "date", withTimezone: true, precision: 6 }).notNull(),
    updatedByUserId: uuid("updatedByUserId").notNull(),
  },
  (t) => [
    index("FuelPrice_organizationId_idx").on(t.organizationId),
    foreignKey({
      name: "FuelPrice_organizationId_fkey",
      columns: [t.organizationId],
      foreignColumns: [organization.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "FuelPrice_updatedByUserId_fkey",
      columns: [t.updatedByUserId],
      foreignColumns: [user.id],
    }).onDelete("cascade"),
  ],
);

// Relations

export const organizationRelations = relations(organization, ({ many }) => ({
  users: many(user, { relationName: "User_organizationId" }),
  fuelCards: many(fuelCard, { relationName: "FuelCard_organizationId" }),
  drivers: many(driver, { relationName: "Driver_organizationId" }),
  vehicles: many(vehicle, { relationName: "Vehicle_organizationId" }),
  cardAssignments: many(cardAssignment, { relationName: "CardAssignment_organizationId" }),
  transactions: many(transaction, { relationName: "Transaction_organizationId" }),
  fuelPrices: many(fuelPrice, { relationName: "FuelPrice_organizationId" }),
}));

export const userRelations = relations(user, ({ one, many }) => ({
  organization: one(organization, {
    fields: [user.organizationId],
    references: [organization.id],
  }),
  accounts: many(account, { relationName: "Account_userId" }),
  sessions: many(session, { relationName: "Session_userId" }),
  verificationTokens: many(verificationToken, { relationName: "VerificationToken_userId" }),
  passwordResetTokens: many(passwordResetToken, { relationName: "PasswordResetToken_userId" }),
  assignedCards: many(cardAssignment, { relationName: "CardAssignment_assignedByUserId" }),
  createdTransactions: many(transaction, { relationName: "Transaction_createdByUserId" }),
}));

export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, {
    fields: [account.userId],
    references: [user.id],
  }),
}));

export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, {
    fields: [session.userId],
    references: [user.id],
  }),
}));

export const verificationTokenRelations = relations(verificationToken, ({ one }) => ({
  user: one(user, {
    fields: [verificationToken.userId],
    references: [user.id],
  }),
}));

export const passwordResetTokenRelations = relations(passwordResetToken, ({ one }) => ({
  user: one(user, {
    fields: [passwordResetToken.userId],
    references: [user.id],
  }),
}));

export const fuelCardRelations = relations(fuelCard, ({ one, many }) => ({
  organization: one(organization, {
    fields: [fuelCard.organizationId],
    references: [organization.id],
  }),
  transactions: many(transaction, { relationName: "Transaction_cardId" }),
  assignments: many(cardAssignment, { relationName: "CardAssignment_cardId" }),
}));

export const driverRelations = relations(driver, ({ one, many }) => ({
  organization: one(organization, {
    fields: [driver.organizationId],
    references: [organization.id],
  }),
  assignments: many(cardAssignment, { relationName: "CardAssignment_driverId" }),
}));

export const vehicleRelations = relations(vehicle, ({ one, many }) => ({
  organization: one(organization, {
    fields: [vehicle.organizationId],
    references: [organization.id],
  }),
  assignments: many(cardAssignment, { relationName: "CardAssignment_vehicleId" }),
}));

export const cardAssignmentRelations = relations(cardAssignment, ({ one }) => ({
  organization: one(organization, {
    fields: [cardAssignment.organizationId],
    references: [organization.id],
  }),
  card: one(fuelCard, {
    fields: [cardAssignment.cardId],
    references: [fuelCard.id],
  }),
  driver: one(driver, {
    fields: [cardAssignment.driverId],
    references: [driver.id],
  }),
  vehicle: one(vehicle, {
    fields: [cardAssignment.vehicleId],
    references: [vehicle.id],
  }),
  assignedBy: one(user, {
    fields: [cardAssignment.assignedByUserId],
    references: [user.id],
  }),
}));

export const transactionRelations = relations(transaction, ({ one }) => ({
  organization: one(organization, {
    fields: [transaction.organizationId],
    references: [organization.id],
  }),
  card: one(fuelCard, {
    fields: [transaction.cardId],
    references: [fuelCard.id],
  }),
  driver: one(driver, {
    fields: [transaction.driverId],
    references: [driver.id],
  }),
  vehicle: one(vehicle, {
    fields: [transaction.vehicleId],
    references: [vehicle.id],
  }),
  createdBy: one(user, {
    fields: [transaction.createdByUserId],
    references: [user.id],
  }),
}));

export const fuelPriceRelations = relations(fuelPrice, ({ one }) => ({
  organization: one(organization, {
    fields: [fuelPrice.organizationId],
    references: [organization.id],
  }),
  updatedBy: one(user, {
    fields: [fuelPrice.updatedByUserId],
    references: [user.id],
  }),
}));
