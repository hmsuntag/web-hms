import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { and, desc, eq, gt, isNull } from "drizzle-orm";
import { db } from "@/db";
import { emailVerificationCodes, members } from "@/db/schema";
import { hashVerificationCode, timingSafeHashEquals } from "@/lib/email";

const MAX_ATTEMPTS = 5;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body?.email || "").trim().toLowerCase();
    const code = String(body?.code || "").trim();
    const rawPurpose = String(body?.purpose || "verify").trim().toLowerCase();
    const purpose = /^[a-z0-9_-]{1,32}$/.test(rawPurpose) ? rawPurpose : "verify";

    if (!email || !/^\d{6}$/.test(code)) {
      return NextResponse.json(
        { error: "Email atau kode 6 digit tidak valid." },
        { status: 400 }
      );
    }

    const now = new Date();
    const [record] = await db
      .select()
      .from(emailVerificationCodes)
      .where(
        and(
          eq(emailVerificationCodes.email, email),
          eq(emailVerificationCodes.purpose, purpose),
          isNull(emailVerificationCodes.consumedAt),
          gt(emailVerificationCodes.expiresAt, now)
        )
      )
      .orderBy(desc(emailVerificationCodes.createdAt))
      .limit(1);

    if (!record) {
      return NextResponse.json(
        { error: "Kode tidak ditemukan atau sudah kedaluwarsa." },
        { status: 400 }
      );
    }

    if (record.attempts >= MAX_ATTEMPTS) {
      await db
        .update(emailVerificationCodes)
        .set({ consumedAt: now })
        .where(eq(emailVerificationCodes.id, record.id));

      return NextResponse.json(
        { error: "Terlalu banyak percobaan salah. Minta kode baru." },
        { status: 429 }
      );
    }

    const expectedHash = hashVerificationCode(code);
    const isMatch = timingSafeHashEquals(record.codeHash, expectedHash);

    if (!isMatch) {
      const nextAttempts = record.attempts + 1;
      await db
        .update(emailVerificationCodes)
        .set({
          attempts: nextAttempts,
          consumedAt: nextAttempts >= MAX_ATTEMPTS ? now : null,
        })
        .where(eq(emailVerificationCodes.id, record.id));

      return NextResponse.json(
        {
          error: "Kode verifikasi salah.",
          remainingAttempts: Math.max(0, MAX_ATTEMPTS - nextAttempts),
        },
        { status: 400 }
      );
    }

    await db
      .update(emailVerificationCodes)
      .set({ consumedAt: now })
      .where(eq(emailVerificationCodes.id, record.id));

    const { userId } = await auth();
    let updatedMembers: Array<{ id: number }> = [];

    if (userId) {
      updatedMembers = await db
        .update(members)
        .set({
          email,
          emailVerified: true,
          emailVerifiedAt: now,
        })
        .where(eq(members.clerkUserId, userId))
        .returning({ id: members.id });
    }

    if (updatedMembers.length === 0) {
      updatedMembers = await db
        .update(members)
        .set({
          emailVerified: true,
          emailVerifiedAt: now,
        })
        .where(eq(members.email, email))
        .returning({ id: members.id });
    }

    return NextResponse.json(
      {
        ok: true,
        verified: true,
        email,
        emailVerified: true,
        emailVerifiedAt: now.toISOString(),
        memberUpdated: updatedMembers.length > 0,
      },
      { status: 200 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Terjadi kesalahan." },
      { status: 500 }
    );
  }
}