import {
  pgTable,
  serial,
  text,
  integer,
  timestamp,
  boolean,
  index,
} from "drizzle-orm/pg-core";

export const members = pgTable("members", {
  id: serial("id").primaryKey(),
  clerkUserId: text("clerk_user_id").notNull().unique(),
  email: text("email").notNull(),
  fullName: text("full_name").notNull(),
  nim: text("nim").notNull(),
  angkatan: text("angkatan").notNull(),
  divisi: text("divisi").default("Anggota Biasa"),
  status: text("status").notNull().default("Aktif"),
  avatarUrl: text("avatar_url"),
  createdAt: timestamp("created_at").defaultNow(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
});

export const posts = pgTable("posts", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  category: text("category").notNull().default("Pengumuman"),
  excerpt: text("excerpt").notNull(),
  content: text("content").notNull(),
  imageUrl: text("image_url"),
  authorId: text("author_id").notNull(),
  authorName: text("author_name").notNull().default("Pengurus HMS"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const emailVerificationCodes = pgTable(
  "email_verification_codes",
  {
    id: serial("id").primaryKey(),
    email: text("email").notNull(),
    purpose: text("purpose").notNull().default("verify"),
    codeHash: text("code_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    consumedAt: timestamp("consumed_at", { withTimezone: true }),
    attempts: integer("attempts").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("email_otp_email_purpose_idx").on(table.email, table.purpose)],
);

/** Galeri, bank materi, dan jadwal. Kolom data berisi JSON (lihat lib/konten.ts). */
export const konten = pgTable(
  "konten",
  {
    id: serial("id").primaryKey(),
    jenis: text("jenis").notNull(),
    data: text("data").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("konten_jenis_idx").on(table.jenis)],
);

/** Dipakai /api/structure. Didaftarkan agar drizzle-kit push tidak menghapusnya. */
export const siteSettings = pgTable("site_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});
