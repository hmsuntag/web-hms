import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { konten } from "@/db/schema";
import { galat, gagal, tolakSelainAdmin } from "@/lib/admin";
import { isJenis, periksaKonten } from "@/lib/konten";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

async function cari(rawId: string) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) return null;
  const [row] = await db.select().from(konten).where(eq(konten.id, id)).limit(1);
  return row ?? null;
}

export async function PATCH(req: Request, { params }: Context) {
  try {
    const ditolak = await tolakSelainAdmin();
    if (ditolak) return ditolak;
    const row = await cari((await params).id);
    if (!row || !isJenis(row.jenis)) return gagal("Data tidak ditemukan.", 404);
    const body = await req.json().catch(() => null);
    const hasil = periksaKonten(row.jenis, body?.data);
    if (hasil.error !== undefined) return gagal(hasil.error, 400);
    await db
      .update(konten)
      .set({ data: JSON.stringify(hasil.data) })
      .where(eq(konten.id, row.id));
    return NextResponse.json({ ok: true });
  } catch (error) {
    return galat("PATCH /api/konten/[id]", error, "Server gagal menyimpan perubahan.");
  }
}

export async function DELETE(_req: Request, { params }: Context) {
  try {
    const ditolak = await tolakSelainAdmin();
    if (ditolak) return ditolak;
    const row = await cari((await params).id);
    if (!row) return gagal("Data tidak ditemukan. Mungkin sudah dihapus.", 404);
    await db.delete(konten).where(eq(konten.id, row.id));
    return NextResponse.json({ ok: true });
  } catch (error) {
    return galat("DELETE /api/konten/[id]", error, "Server gagal menghapus data.");
  }
}
