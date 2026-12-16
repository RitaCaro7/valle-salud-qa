import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const accounts = sqliteTable("accounts", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  surname: text("surname"),
  username: text("username").unique(),
  email: text("email").notNull().unique(),
  country: text("country"),
  identificationNumber: text("identification_number"),
  age: integer("age"),
  dependents: integer("dependents"),
  phone: text("phone"),
  salt: text("salt").notNull(),
  passwordHash: text("password_hash").notNull(),
});

export const sessions = sqliteTable("sessions", {
  tokenHash: text("token_hash").primaryKey(),
  accountId: text("account_id").notNull().references(() => accounts.id, { onDelete: "cascade" }),
  expiresAt: integer("expires_at").notNull(),
});

export const contacts = sqliteTable("contacts", {
  ticket: text("ticket").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  subject: text("subject").notNull(),
  message: text("message").notNull(),
  createdAt: integer("created_at").notNull(),
});
