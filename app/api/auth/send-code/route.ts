import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "@clerk/nextjs/server";
import { and, desc, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { emailVerificationCodes } from "@/db/schema";
import { emailUtama, galat, gagal } from "@/lib/admin";
import {
  OTP_PURPOSE,
  generateVerificationCode,
  hashVerificationCode,
  sendVerificationCodeEmail,
} from "@/lib/email";

const COOLDOWN_SECONDS = 60;
const TTL_MINUTES = 10;

export async function POST(req: NextRequest) {
  try {
    // Kode hanya dikirim ke email akun yang sedang masuk, supaya API ini tidak bisa
    // dipakai mengirim email atas nama HMS ke orang lain.
    const user = await currentUser();
    if (!user) return gagal("Silakan masuk terlebih dahulu.", 401);
    const email = emailUtama(user);
    if (!email) return gagal("Akun Anda belum memiliki email utama.", 400);
    const body = await req.json().catch(() => null);
    const diminta = String(body?.email ?? "")
      .trim()
      .toLowerCase();
    if (diminta && diminta !== email)
      return gagal(`Kode hanya bisa dikirim ke email akun Anda (${email}).`, 400);
    const name = user.fullName ?? undefined;
    const purpose = OTP_PURPOSE;

    const now = new Date();
    const cooldownCutoff = new Date(now.getTime() - COOLDOWN_SECONDS * 1000);

    const [recent] = await db
      .select({ createdAt: emailVerificationCodes.createdAt })
      .from(emailVerificationCodes)
      .where(
        and(
          eq(emailVerificationCodes.email, email),
          eq(emailVerificationCodes.purpose, purpose),
          gt(emailVerificationCodes.createdAt, cooldownCutoff),
        ),
      )
      .orderBy(desc(emailVerificationCodes.createdAt))
      .limit(1);

    if (recent) {
      const elapsedSec = Math.floor(
        (now.getTime() - new Date(recent.createdAt).getTime()) / 1000,
      );
      const retryAfterSeconds = Math.max(1, COOLDOWN_SECONDS - elapsedSec);
      return NextResponse.json(
        { error: "Tunggu sebelum meminta kode baru.", retryAfterSeconds },
        { status: 429 },
      );
    }

    const code = generateVerificationCode();
    const codeHash = hashVerificationCode(code);
    const expiresAt = new Date(now.getTime() + TTL_MINUTES * 60 * 1000);

    const [inserted] = await db
      .insert(emailVerificationCodes)
      .values({
        email,
        purpose,
        codeHash,
        expiresAt,
        attempts: 0,
      })
      .returning({ id: emailVerificationCodes.id });

    const result = await sendVerificationCodeEmail({ to: email, name, code });

    if (!result.ok) {
      if (inserted?.id) {
        await db
          .delete(emailVerificationCodes)
          .where(eq(emailVerificationCodes.id, inserted.id));
      }
      return galat(
        "Kirim OTP",
        result.error,
        "Email kode verifikasi gagal dikirim. Hubungi pengurus HMS.",
      );
    }

    return NextResponse.json(
      {
        ok: true,
        expiresInSeconds: TTL_MINUTES * 60,
        message: "Kode verifikasi terkirim.",
      },
      { status: 200 },
    );
  } catch (err) {
    return galat("POST /api/auth/send-code", err, "Kode verifikasi gagal dibuat.");
  }
}
