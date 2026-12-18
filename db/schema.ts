import { pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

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
