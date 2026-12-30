import { NextResponse } from "next/server";
import { currentUser } from "@clerk/nextjs/server";
import { and, desc, eq, ilike, or } from "drizzle-orm";
import { db } from "@/db";
import { members } from "@/db/schema";
import { adalahAdmin, galat } from "@/lib/admin";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const q = (searchParams.get("q") ?? "").trim();
    const status = (searchParams.get("status") ?? "Semua").trim();
    const angkatan = (searchParams.get("angkatan") ?? "").trim();

    // NIM adalah data pribadi: hanya admin yang menerima dan bisa mencarinya.
    const admin = adalahAdmin(await currentUser());
    const conditions = [];

    if (status === "Aktif" || status === "Alumni") {
      conditions.push(eq(members.status, status));
    }

    if (angkatan) {
      conditions.push(eq(members.angkatan, angkatan));
    }

    if (q) {
      const pattern = `%${q.slice(0, 100).replace(/[\\%_]/g, "\\$&")}%`;
      conditions.push(
        or(
          ilike(members.fullName, pattern),
          admin ? ilike(members.nim, pattern) : undefined,
          ilike(members.angkatan, pattern),
          ilike(members.divisi, pattern),
        ),
      );
    }

    const rows = await db
      .select({
        id: members.id,
        fullName: members.fullName,
        ...(admin ? { nim: members.nim } : {}),
        angkatan: members.angkatan,
        divisi: members.divisi,
        status: members.status,
      })
      .from(members)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(members.angkatan), members.fullName);

    const allRows = await db
      .select({
        angkatan: members.angkatan,
        status: members.status,
      })
      .from(members);

    const angkatanList = Array.from(
      new Set(allRows.map((r) => r.angkatan).filter(Boolean)),
    ).sort((a, b) => b.localeCompare(a));

    const counts = {
      total: allRows.length,
      aktif: allRows.filter((r) => r.status === "Aktif").length,
      alumni: allRows.filter((r) => r.status === "Alumni").length,
    };

    return NextResponse.json({
      members: rows,
      angkatanList,
      counts,
    });
  } catch (err) {
    return galat("GET /api/members/directory", err, "Data anggota belum bisa dimuat.");
  }
}
