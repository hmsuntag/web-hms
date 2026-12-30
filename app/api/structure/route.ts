import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { alamatGambarSah, galat, gagal, tolakSelainAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";

const STRUCTURE_KEY = "org_structure_v1";

async function ensureTable() {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS site_settings (
      key text PRIMARY KEY,
      value text NOT NULL,
      updated_at timestamptz NOT NULL DEFAULT now()
    )
  `);
}

const teks = (value: unknown, max: number) =>
  String(value ?? "")
    .trim()
    .slice(0, max);

/** Hanya menyimpan kolom yang dikenal, dengan panjang yang wajar. */
function rapikanPengurus(list: unknown) {
  if (!Array.isArray(list)) return [];
  return list.slice(0, 100).map((item) => {
    const photoUrl = teks(item?.photoUrl, 2000);
    return {
      id: teks(item?.id, 100),
      role: teks(item?.role, 100),
      name: teks(item?.name, 150),
      ...(photoUrl && alamatGambarSah(photoUrl) ? { photoUrl } : {}),
    };
  });
}

export async function GET() {
  try {
    await ensureTable();
    const res = await db.execute(
      sql`SELECT value FROM site_settings WHERE key = ${STRUCTURE_KEY} LIMIT 1`,
    );
    const rows = (res as unknown as { rows?: { value: string }[] }).rows ?? [];
    return NextResponse.json(
      rows.length ? JSON.parse(rows[0].value) : { coreLeadership: [], divisions: [] },
    );
  } catch (error) {
    return galat("GET /api/structure", error, "Struktur belum bisa dimuat.");
  }
}

export async function PUT(req: Request) {
  try {
    const ditolak = await tolakSelainAdmin();
    if (ditolak) return ditolak;

    const body = await req.json().catch(() => null);
    if (!Array.isArray(body?.coreLeadership) || !Array.isArray(body?.divisions))
      return gagal("Data struktur tidak lengkap.", 400);
    const coreLeadership = rapikanPengurus(body.coreLeadership);
    const divisions = body.divisions.slice(0, 50).map((div: Record<string, unknown>) => ({
      id: teks(div?.id, 100),
      name: teks(div?.name, 150),
      focus: teks(div?.focus, 1000),
      officers: rapikanPengurus(div?.officers),
    }));

    await ensureTable();
    const payload = JSON.stringify({ coreLeadership, divisions });
    await db.execute(sql`
      INSERT INTO site_settings (key, value, updated_at)
      VALUES (${STRUCTURE_KEY}, ${payload}, now())
      ON CONFLICT (key)
      DO UPDATE SET value = EXCLUDED.value, updated_at = now()
    `);
    return NextResponse.json({ ok: true, coreLeadership, divisions });
  } catch (error) {
    return galat("PUT /api/structure", error, "Server gagal menyimpan struktur.");
  }
}
