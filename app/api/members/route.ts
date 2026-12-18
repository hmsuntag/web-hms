import { NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { members } from "@/db/schema";

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rows = await db
      .select()
      .from(members)
      .where(eq(members.clerkUserId, userId))
      .limit(1);

    return NextResponse.json({ member: rows[0] ?? null });
  } catch (err) {
    console.error("GET /api/members error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Database error" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await currentUser();
    const email =
      user?.primaryEmailAddress?.emailAddress?.trim() || `${userId}@clerk.local`;

    const body = await req.json();
    const fullName = String(body.fullName ?? "").trim();
    const nim = String(body.nim ?? "").trim();
    const angkatan = String(body.angkatan ?? body.batchYear ?? "").trim();
    const divisiInput = String(body.divisi ?? body.division ?? "").trim();
    const divisi = divisiInput || "Anggota Biasa";
    const rawStatus = String(body.status ?? "Aktif").trim();
    const status = rawStatus === "Alumni" ? "Alumni" : "Aktif";
    const avatarUrl =
      typeof body.avatarUrl === "string" && body.avatarUrl.trim()
        ? body.avatarUrl.trim()
        : null;

    if (!fullName || !nim || !angkatan) {
      return NextResponse.json(
        { error: "Nama lengkap, NIM, dan angkatan wajib diisi." },
        { status: 400 }
      );
    }

    const existing = await db
      .select()
      .from(members)
      .where(eq(members.clerkUserId, userId))
      .limit(1);

    if (existing.length > 0) {
      const [updated] = await db
        .update(members)
        .set({
          fullName,
          nim,
          angkatan,
          divisi,
          status,
          avatarUrl: avatarUrl ?? existing[0].avatarUrl,
          email,
        })
        .where(eq(members.clerkUserId, userId))
        .returning();

      return NextResponse.json({ member: updated });
    }

    const [created] = await db
      .insert(members)
      .values({
        clerkUserId: userId,
        email,
        fullName,
        nim,
        angkatan,
        divisi,
        status,
        avatarUrl,
      })
      .returning();

    return NextResponse.json({ member: created }, { status: 201 });
  } catch (err) {
    console.error("POST /api/members error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Database error" },
      { status: 500 }
    );
  }
}
