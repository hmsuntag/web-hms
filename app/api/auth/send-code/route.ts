import { NextRequest, NextResponse } from "next/server";
import { generateVerificationCode, sendVerificationCodeEmail } from "@/lib/email";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body?.email || "").trim().toLowerCase();
    const name = String(body?.name || "").trim();

    if (!email || !email.includes("@")) {
      return NextResponse.json({ error: "Email tidak valid." }, { status: 400 });
    }

    const code = generateVerificationCode(6);
    const result = await sendVerificationCodeEmail({ to: email, code, name });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error || "Gagal mengirim email.", skipped: result.skipped ?? false },
        { status: result.skipped ? 503 : 500 }
      );
    }

    return NextResponse.json({ ok: true, message: "Kode verifikasi terkirim." }, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Terjadi kesalahan." },
      { status: 500 }
    );
  }
}
