CREATE TABLE "email_verification_codes" (
	"id" serial PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"purpose" text DEFAULT 'verify' NOT NULL,
	"code_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"consumed_at" timestamp with time zone,
	"attempts" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "members" (
	"id" serial PRIMARY KEY NOT NULL,
	"clerk_user_id" text NOT NULL,
	"email" text NOT NULL,
	"full_name" text NOT NULL,
	"nim" text NOT NULL,
	"angkatan" text NOT NULL,
	"divisi" text DEFAULT 'Anggota Biasa',
	"status" text DEFAULT 'Aktif' NOT NULL,
	"avatar_url" text,
	"created_at" timestamp DEFAULT now(),
	"email_verified" boolean DEFAULT false NOT NULL,
	"email_verified_at" timestamp with time zone,
	CONSTRAINT "members_clerk_user_id_unique" UNIQUE("clerk_user_id")
);
--> statement-breakpoint
CREATE TABLE "org_structure" (
	"id" serial PRIMARY KEY NOT NULL,
	"division" text NOT NULL,
	"role_title" text NOT NULL,
	"member_name" text NOT NULL,
	"nim" text,
	"angkatan" text,
	"period" text DEFAULT '2025/2026' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "posts" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"category" text DEFAULT 'Pengumuman' NOT NULL,
	"excerpt" text NOT NULL,
	"content" text NOT NULL,
	"image_url" text,
	"author_id" text NOT NULL,
	"author_name" text DEFAULT 'Pengurus HMS' NOT NULL,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX "email_otp_email_purpose_idx" ON "email_verification_codes" USING btree ("email","purpose");