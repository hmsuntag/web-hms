import { NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import { and, eq, isNotNull, lt } from "drizzle-orm";
import { db } from "@/db";
import { emailVerificationCodes, members } from "@/db/schema";
import { alamatGambarSah, emailUtama, galat, gagal } from "@/lib/admin";
import { periksaAnggota } from "@/lib/anggota";
import { MAX_ATTEMPTS, OTP_PURPOSE } from "@/lib/email";

export const dynamic = "force-dynamic";

const milik = (userId: string) =>
  db.select().from(members).where(eq(members.clerkUserId, userId)).limit(1);

/** Bukti dari server bahwa OTP untuk email ini pernah dimasukkan dengan benar. */
async function otpBerhasil(email: string) {
  const [row] = await db
    .select({ id: emailVerificationCodes.id })
    .from(emailVerificationCodes)
    .where(
      and(
        eq(emailVerificationCodes.email, email),
        eq(emailVerificationCodes.purpose, OTP_PURPOSE),
        isNotNull(emailVerificationCodes.consumedAt),
        // Kode yang hangus karena terlalu banyak salah punya attempts = MAX_ATTEMPTS.
        lt(emailVerificationCodes.attempts, MAX_ATTEMPTS),
      ),
    )
    .limit(1);
  return Boolean(row);
}

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) return gagal("Silakan masuk terlebih dahulu.", 401);
    const [member] = await milik(userId);
    return NextResponse.json({ member: member ?? null });
  } catch (error) {
    return galat("GET /api/members", error, "Biodata belum bisa dimuat.");
  }
}

export async function POST(req: Request) {
  try {
    const user = await currentUser();
    if (!user) return gagal("Silakan masuk terlebih dahulu.", 401);
    const email = emailUtama(user);
    if (!email) return gagal("Akun Anda belum memiliki email utama.", 400);

    const body = await req.json().catch(() => null);
    const hasil = periksaAnggota(body);
    if (!hasil.data) return gagal(hasil.error, 400);

    const [existing] = await milik(user.id);

    // Kolom avatarUrl kosong berarti foto dihapus; tidak dikirim berarti tidak berubah.
    const avatarUrl =
      typeof body.avatarUrl === "string"
        ? body.avatarUrl.trim() || null
        : (existing?.avatarUrl ?? null);
    if (avatarUrl && avatarUrl !== existing?.avatarUrl && !alamatGambarSah(avatarUrl))
      return gagal("Alamat foto tidak valid.", 400);

    // Status verifikasi ditentukan server. emailVerified dari browser diabaikan.
    const sudah =
      existing?.emailVerified && existing.email.trim().toLowerCase() === email;
    if (!sudah && !(await otpBerhasil(email)))
      return gagal(`Verifikasi OTP untuk ${email} terlebih dahulu.`, 403);

    const values = {
      ...hasil.data,
      avatarUrl,
      email,
      emailVerified: true,
      emailVerifiedAt: (sudah && existing?.emailVerifiedAt) || new Date(),
    };
    const [member] = await db
      .insert(members)
      .values({ clerkUserId: user.id, ...values })
      .onConflictDoUpdate({ target: members.clerkUserId, set: values })
      .returning();
    return NextResponse.json({ member }, { status: existing ? 200 : 201 });
  } catch (error) {
    return galat("POST /api/members", error, "Server gagal menyimpan biodata.");
  }
}
