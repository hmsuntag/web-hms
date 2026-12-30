import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "@clerk/nextjs/server";
import { and, desc, eq, gt, isNull, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { emailVerificationCodes as codes, members } from "@/db/schema";
import { emailUtama, galat, gagal } from "@/lib/admin";
import {
  MAX_ATTEMPTS,
  OTP_PURPOSE,
  hashVerificationCode,
  timingSafeHashEquals,
} from "@/lib/email";

export async function POST(req: NextRequest) {
  try {
    const user = await currentUser();
    if (!user) return gagal("Silakan masuk terlebih dahulu.", 401);
    const email = emailUtama(user);
    if (!email) return gagal("Akun Anda belum memiliki email utama.", 400);

    const body = await req.json().catch(() => null);
    const code = String(body?.code ?? "").trim();
    if (!/^\d{6}$/.test(code)) return gagal("Kode harus 6 angka.", 400);

    const now = new Date();
    const [record] = await db
      .select()
      .from(codes)
      .where(
        and(
          eq(codes.email, email),
          eq(codes.purpose, OTP_PURPOSE),
          isNull(codes.consumedAt),
          gt(codes.expiresAt, now),
        ),
      )
      .orderBy(desc(codes.createdAt))
      .limit(1);
    if (!record) return gagal("Kode tidak ditemukan atau sudah kedaluwarsa.", 400);

    // Jatah percobaan dipotong dulu dalam satu perintah, supaya banyak permintaan
    // bersamaan tidak bisa menebak lebih dari MAX_ATTEMPTS kali.
    const [attempt] = await db
      .update(codes)
      .set({ attempts: sql`${codes.attempts} + 1` })
      .where(
        and(
          eq(codes.id, record.id),
          isNull(codes.consumedAt),
          lt(codes.attempts, MAX_ATTEMPTS),
        ),
      )
      .returning({ attempts: codes.attempts });
    if (!attempt) return gagal("Terlalu banyak percobaan salah. Minta kode baru.", 429);

    if (!timingSafeHashEquals(record.codeHash, hashVerificationCode(code))) {
      return NextResponse.json(
        {
          error: "Kode verifikasi salah.",
          remainingAttempts: Math.max(0, MAX_ATTEMPTS - attempt.attempts),
        },
        { status: 400 },
      );
    }

    // attempts < MAX_ATTEMPTS bersama consumedAt menandai kode yang berhasil dipakai.
    await db
      .update(codes)
      .set({ consumedAt: now, attempts: attempt.attempts - 1 })
      .where(eq(codes.id, record.id));
    await db
      .update(members)
      .set({ email, emailVerified: true, emailVerifiedAt: now })
      .where(eq(members.clerkUserId, user.id));

    return NextResponse.json({ ok: true, verified: true, email });
  } catch (error) {
    return galat("POST /api/auth/verify-code", error, "Kode belum bisa diperiksa.");
  }
}
