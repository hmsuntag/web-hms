import crypto from "crypto";
import { Resend } from "resend";

export const OTP_PURPOSE = "verify";
export const MAX_ATTEMPTS = 5;

const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

let resendClient: Resend | null = null;

function getResendClient() {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return null;
  if (!resendClient) {
    resendClient = new Resend(apiKey);
  }
  return resendClient;
}

export function generateVerificationCode(length = 6): string {
  const max = 10 ** length;
  const min = 10 ** (length - 1);
  return String(crypto.randomInt(min, max));
}

export function hashVerificationCode(code: string): string {
  return crypto.createHash("sha256").update(code).digest("hex");
}

export async function sendVerificationCodeEmail(params: {
  to: string;
  code: string;
  name?: string;
}): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
  const client = getResendClient();
  const from = process.env.EMAIL_FROM || "HMS UNTAG Samarinda <noreply@hmsuntagsmd.my.id>";

  if (!client) {
    return { ok: false, skipped: true, error: "RESEND_API_KEY belum dikonfigurasi." };
  }

  try {
    const recipientName = params.name?.trim() || "Anggota HMS";
    const { error } = await client.emails.send({
      from,
      to: params.to,
      subject: `Kode Verifikasi HMS UNTAG Samarinda: ${params.code}`,
      text: `Halo ${recipientName},\n\nKode verifikasi Anda: ${params.code}\nBerlaku 10 menit. Abaikan email ini jika Anda tidak memintanya.`,
      html: `
        <div style="font-family: Arial, sans-serif; line-height: 1.5; color: #111;">
          <h2 style="margin-bottom: 8px;">Verifikasi Portal HMS UNTAG Samarinda</h2>
          <p>Halo ${escapeHtml(recipientName)},</p>
          <p>Gunakan kode berikut untuk verifikasi:</p>
          <div style="font-size: 28px; font-weight: 700; letter-spacing: 6px; padding: 12px 16px; background: #f4f4f5; display: inline-block; border-radius: 8px;">
            ${params.code}
          </div>
          <p style="margin-top: 16px; font-size: 13px; color: #555;">
            Kode berlaku 10 menit. Jika Anda tidak memintanya, abaikan pesan ini.
          </p>
        </div>
      `,
    });

    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal mengirim email.",
    };
  }
}

export function timingSafeHashEquals(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}
