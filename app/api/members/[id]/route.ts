import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { members } from "@/db/schema";
import { galat, gagal, tolakSelainAdmin } from "@/lib/admin";
import { periksaAnggota } from "@/lib/anggota";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const ditolak = await tolakSelainAdmin();
    if (ditolak) return ditolak;

    const id = Number((await params).id);
    if (!Number.isInteger(id) || id < 1 || id > 2147483647)
      return gagal("ID anggota tidak valid.", 400);

    const hasil = periksaAnggota(await req.json().catch(() => null));
    if (!hasil.data) return gagal(hasil.error, 400);

    const [member] = await db
      .update(members)
      .set(hasil.data)
      .where(eq(members.id, id))
      .returning();
    if (!member) return gagal("Anggota tidak ditemukan.", 404);
    return NextResponse.json({ member });
  } catch (error) {
    return galat("PATCH /api/members/[id]", error, "Server gagal menyimpan perubahan.");
  }
}
