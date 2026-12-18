import { NextResponse } from "next/server";
import { and, desc, eq, ilike, or } from "drizzle-orm";
import { db } from "@/db";
import { members } from "@/db/schema";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const q = (searchParams.get("q") ?? "").trim();
    const status = (searchParams.get("status") ?? "Semua").trim();
    const angkatan = (searchParams.get("angkatan") ?? "").trim();

    const conditions = [];

    if (status === "Aktif" || status === "Alumni") {
      conditions.push(eq(members.status, status));
    }

    if (angkatan) {
      conditions.push(eq(members.angkatan, angkatan));
    }

    if (q) {
      const pattern = `%${q}%`;
      conditions.push(
        or(
          ilike(members.fullName, pattern),
          ilike(members.nim, pattern),
          ilike(members.angkatan, pattern),
          ilike(members.divisi, pattern)
        )
      );
    }

    const rows = await db
      .select({
        id: members.id,
        fullName: members.fullName,
        nim: members.nim,
        angkatan: members.angkatan,
        divisi: members.divisi,
        status: members.status,
        avatarUrl: members.avatarUrl,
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
      new Set(allRows.map((r) => r.angkatan).filter(Boolean))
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
    console.error("GET /api/members/directory error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Database error" },
      { status: 500 }
    );
  }
}
