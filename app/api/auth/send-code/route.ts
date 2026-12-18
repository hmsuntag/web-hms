import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { emailVerificationCodes } from "@/db/schema";
import {
  generateVerificationCode,
  hashVerificationCode,
  sendVerificationCodeEmail,
} from "@/lib/email";

const COOLDOWN_SECONDS = 60;
const TTL_MINUTES = 10;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body?.email || "").trim().toLowerCase();
    const name = String(body?.name || "").trim() || undefined;
    const rawPurpose = String(body?.purpose || "verify").trim().toLowerCase();
    const purpose = /^[a-z0-9_-]{1,32}$/.test(rawPurpose) ? rawPurpose : "verify";

    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Email tidak valid." },
        { status: 400 }
      );
    }

    const now = new Date();
    const cooldownCutoff = new Date(now.getTime() - COOLDOWN_SECONDS * 1000);

    const [recent] = await db
      .select({ createdAt: emailVerificationCodes.createdAt })
      .from(emailVerificationCodes)
      .where(
        and(
          eq(emailVerificationCodes.email, email),
          eq(emailVerificationCodes.purpose, purpose),
          gt(emailVerificationCodes.createdAt, cooldownCutoff)
        )
      )
      .orderBy(desc(emailVerificationCodes.createdAt))
      .limit(1);

    if (recent) {
      const elapsedSec = Math.floor((now.getTime() - new Date(recent.createdAt).getTime()) / 1000);
      const retryAfterSeconds = Math.max(1, COOLDOWN_SECONDS - elapsedSec);
      return NextResponse.json(
        { error: "Tunggu sebelum meminta kode baru.", retryAfterSeconds },
        { status: 429 }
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
      return NextResponse.json(
        { error: result.error || "Gagal mengirim email.", skipped: result.skipped ?? false },
        { status: result.skipped ? 503 : 500 }
      );
    }

    return NextResponse.json(
      { ok: true, expiresInSeconds: TTL_MINUTES * 60, message: "Kode verifikasi terkirim." },
      { status: 200 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Terjadi kesalahan." },
      { status: 500 }
    );
  }
}
