import { NextResponse } from "next/server";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { konten } from "@/db/schema";
import { galat, gagal, tolakSelainAdmin } from "@/lib/admin";
import { isJenis, periksaKonten } from "@/lib/konten";

export const dynamic = "force-dynamic";

/** Tabel dibuat otomatis saat admin pertama kali menyimpan. */
async function siapkanTabel() {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS konten (
      id serial PRIMARY KEY NOT NULL,
      jenis text NOT NULL,
      data text NOT NULL,
      created_at timestamp DEFAULT now() NOT NULL
    )
  `);
  await db.execute(sql`CREATE INDEX IF NOT EXISTS konten_jenis_idx ON konten (jenis)`);
}

/** 42P01 adalah kode Postgres untuk tabel yang belum ada. */
function tabelBelumAda(error: unknown) {
  const e = error as { code?: string; cause?: { code?: string } } | null;
  return e?.code === "42P01" || e?.cause?.code === "42P01";
}

// Terbuka untuk umum: /api/konten?jenis=galeri
export async function GET(req: Request) {
  const jenis = new URL(req.url).searchParams.get("jenis");
  if (!isJenis(jenis)) return gagal("Jenis konten tidak dikenal.", 400);
  try {
    const rows = await db
      .select({ id: konten.id, data: konten.data })
      .from(konten)
      .where(eq(konten.jenis, jenis))
      .orderBy(desc(konten.id));
    return NextResponse.json({
      items: rows.map((row) => ({ ...JSON.parse(row.data), id: row.id })),
    });
  } catch (error) {
    if (tabelBelumAda(error)) return NextResponse.json({ items: [] });
    return galat("GET /api/konten", error, "Data belum bisa dimuat.");
  }
}

export async function POST(req: Request) {
  try {
    const ditolak = await tolakSelainAdmin();
    if (ditolak) return ditolak;
    const body = await req.json().catch(() => null);
    if (!isJenis(body?.jenis)) return gagal("Jenis konten tidak dikenal.", 400);
    const hasil = periksaKonten(body.jenis, body.data);
    if (hasil.error !== undefined) return gagal(hasil.error, 400);
    await siapkanTabel();
    await db
      .insert(konten)
      .values({ jenis: body.jenis, data: JSON.stringify(hasil.data) });
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    return galat("POST /api/konten", error, "Server gagal menyimpan data.");
  }
}
