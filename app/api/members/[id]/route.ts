import { NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { members } from "@/db/schema";

const ADMIN_EMAIL = "hmsuntag@gmail.com";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await currentUser();
    const emails = [
      user?.primaryEmailAddress?.emailAddress,
      ...(user?.emailAddresses?.map((e) => e.emailAddress) ?? []),
    ]
      .filter((v): v is string => Boolean(v))
      .map((v) => v.trim().toLowerCase());

    if (!emails.includes(ADMIN_EMAIL)) {
      return NextResponse.json({ error: "Forbidden: admin only" }, { status: 403 });
    }

    const { id } = await context.params;
    const memberId = Number(id);
    if (!Number.isInteger(memberId) || memberId <= 0) {
      return NextResponse.json({ error: "ID anggota tidak valid" }, { status: 400 });
    }

    const body = await req.json();
    const fullName = String(body.fullName ?? body.namaLengkap ?? "").trim();
    const nim = String(body.nim ?? "").trim();
    const angkatan = String(body.angkatan ?? body.batchYear ?? "2025").trim();
    const divisiRaw = body.divisi ?? body.division;
    const divisi = divisiRaw ? String(divisiRaw).trim() : "Anggota Biasa";
    const status = body.status === "Alumni" ? "Alumni" : "Aktif";

    if (!fullName || !nim) {
      return NextResponse.json(
        { error: "Nama lengkap dan NIM wajib diisi" },
        { status: 400 }
      );
    }

    const [updated] = await db
      .update(members)
      .set({
        fullName,
        nim,
        angkatan,
        divisi,
        status,
      })
      .where(eq(members.id, memberId))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Anggota tidak ditemukan" }, { status: 404 });
    }

    return NextResponse.json({ member: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal memperbarui anggota" },
      { status: 500 }
    );
  }
}
