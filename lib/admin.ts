import { NextResponse } from "next/server";
import { currentUser } from "@clerk/nextjs/server";

const ADMIN_EMAIL = "hmsuntag@gmail.com";

export const gagal = (error: string, status: number) =>
  NextResponse.json({ error }, { status });

type Pengguna = Awaited<ReturnType<typeof currentUser>>;

/** Email admin harus sudah terverifikasi di Clerk, bukan sekadar tercantum di akun. */
export function adalahAdmin(user: Pengguna) {
  return Boolean(
    user?.emailAddresses.some(
      (item) =>
        item.emailAddress.trim().toLowerCase() === ADMIN_EMAIL &&
        item.verification?.status === "verified",
    ),
  );
}

/** Mengembalikan respons penolakan, atau null bila pengirim adalah admin. */
export async function tolakSelainAdmin() {
  const user = await currentUser();
  if (!user) return gagal("Silakan masuk terlebih dahulu.", 401);
  return adalahAdmin(user) ? null : gagal("Hanya admin yang boleh melakukan ini.", 403);
}

export const emailUtama = (user: Pengguna) =>
  user?.primaryEmailAddress?.emailAddress.trim().toLowerCase() || null;

/** Mencatat rincian di log server; pengunjung hanya menerima pesan umum. */
export function galat(label: string, error: unknown, pesan: string) {
  console.error(`${label} gagal:`, error);
  return gagal(pesan, 500);
}

/** Alamat gambar yang aman ditampilkan: https atau jalur di situs ini. */
export const alamatGambarSah = (value: string) =>
  value.length <= 2000 && /^(https:\/\/[^\s]+|\/(?!\/)[^\s]*)$/.test(value);
