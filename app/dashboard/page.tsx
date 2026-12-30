"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserButton, useUser } from "@clerk/nextjs";
import { OtpVerificationBox } from "@/components/OtpVerificationBox";

type MemberForm = {
  fullName: string;
  nim: string;
  batchYear: string;
  division: string;
  status: "Aktif" | "Alumni";
  avatarUrl: string;
};

type Notice = {
  tone: "success" | "info" | "error";
  text: string;
};

const NAV_LINKS = [
  { href: "/", label: "Beranda" },
  { href: "/anggota", label: "Anggota" },
  { href: "/berita", label: "Berita" },
  { href: "/struktur", label: "Struktur" },
];

const STATUS_OPTIONS: MemberForm["status"][] = ["Aktif", "Alumni"];

const NOTICE_STYLES: Record<Notice["tone"], string> = {
  success: "border-emerald-400/30 bg-emerald-400/10 text-emerald-100",
  info: "border-cyan-400/30 bg-cyan-400/10 text-cyan-100",
  error: "border-rose-400/40 bg-rose-400/10 text-rose-100",
};

const FOCUS_RING =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300";

const PANEL = "rounded-2xl border border-white/10 bg-[#12161f]";

const LABEL = "mb-2 block text-sm font-medium text-slate-200";

// text-base di ponsel mencegah iOS Safari melakukan zoom otomatis saat input difokus.
const INPUT =
  "h-12 w-full rounded-lg border border-white/15 bg-[#0b0e14] px-3.5 text-base text-white placeholder:text-slate-500 outline-none transition-colors hover:border-white/25 focus:border-cyan-300 focus:ring-2 focus:ring-cyan-300/25 sm:text-sm";

const SECONDARY_BUTTON = `inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-lg border border-white/15 px-4 text-sm font-medium text-slate-100 transition-colors hover:bg-white/10 ${FOCUS_RING}`;

export default function DashboardPage() {
  const router = useRouter();
  const { user } = useUser();
  const clerkEmail = user?.primaryEmailAddress?.emailAddress || "hmsuntag@gmail.com";
  const clerkName = user?.fullName || "Pengurus HMS";

  const [form, setForm] = useState<MemberForm>({
    fullName: "",
    nim: "",
    batchYear: "2025",
    division: "",
    status: "Aktif",
    avatarUrl: "",
  });
  const [verifiedEmail, setVerifiedEmail] = useState<string | null>(null);
  const [showOtpBox, setShowOtpBox] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  async function loadMember() {
    const res = await fetch("/api/members", { cache: "no-store" });
    const text = await res.text();
    if (!res.ok || !text) return null;
    try {
      return JSON.parse(text);
    } catch {
      return null;
    }
  }

  useEffect(() => {
    loadMember()
      .then((data) => {
        if (data?.member) {
          setForm({
            fullName: data.member.fullName ?? data.member.namaLengkap ?? "",
            nim: data.member.nim ?? "",
            batchYear: String(data.member.batchYear ?? data.member.angkatan ?? "2025"),
            division: data.member.division ?? data.member.divisi ?? "",
            status: data.member.status === "Alumni" ? "Alumni" : "Aktif",
            avatarUrl: data.member.avatarUrl ?? "",
          });

          const isVerified = Boolean(
            data.member.emailVerified ??
              data.member.isVerified ??
              data.member.emailVerifiedAt
          );
          if (isVerified) {
            const savedEmail = String(
              data.member.email ?? data.member.verifiedEmail ?? clerkEmail
            )
              .trim()
              .toLowerCase();
            setVerifiedEmail(savedEmail);
            setShowOtpBox(false);
          } else {
            setVerifiedEmail(null);
          }
        }
      })
      .finally(() => setLoading(false));
  }, [clerkEmail]);

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;

    setUploading(true);
    setNotice(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "avatars");

      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const raw = await res.text();
      const data = raw ? JSON.parse(raw) : {};
      if (!res.ok || !data.url) {
        setNotice({
          tone: "error",
          text: data.error ?? `Gagal upload foto (HTTP ${res.status}).`,
        });
      } else {
        setForm((prev) => ({ ...prev, avatarUrl: data.url }));
        setNotice({
          tone: "info",
          text: "Foto terunggah. Klik Simpan Biodata untuk menyimpan.",
        });
      }
    } catch (err) {
      setNotice({
        tone: "error",
        text: err instanceof Error ? err.message : "Kesalahan saat upload.",
      });
    } finally {
      setUploading(false);
      input.value = "";
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!verifiedEmail) {
      setNotice({
        tone: "error",
        text: "Verifikasi OTP email terlebih dahulu sebelum menyimpan biodata.",
      });
      return;
    }

    setSaving(true);
    setNotice(null);

    try {
      const res = await fetch("/api/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          email: verifiedEmail,
          verifiedEmail,
          emailVerified: true,
        }),
      });

      const rawText = await res.text();
      let data: { error?: string } = {};
      if (rawText) {
        try {
          data = JSON.parse(rawText);
        } catch {
          data = { error: rawText };
        }
      }

      if (!res.ok) {
        setNotice({
          tone: "error",
          text: data.error ?? `Gagal menyimpan (HTTP ${res.status}).`,
        });
      } else {
        const refreshed = await loadMember();
        const stillVerified = Boolean(
          refreshed?.member?.emailVerified ??
            refreshed?.member?.isVerified ??
            refreshed?.member?.emailVerifiedAt
        );
        if (stillVerified) {
          setVerifiedEmail(
            String(refreshed?.member?.email ?? verifiedEmail).trim().toLowerCase()
          );
          setShowOtpBox(false);
        }
        setNotice({
          tone: "success",
          text: "Biodata dan status verifikasi tersimpan.",
        });
        router.refresh();
      }
    } catch (err) {
      setNotice({
        tone: "error",
        text: err instanceof Error ? err.message : "Kesalahan jaringan.",
      });
    } finally {
      setSaving(false);
    }
  }

  const initial = form.fullName.trim().charAt(0).toUpperCase();

  return (
    <div className="min-h-screen bg-[#0b0e14] text-slate-100">
      <header className="z-20 border-b border-white/10 bg-[#0b0e14] md:sticky md:top-0">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 px-4 sm:px-6">
          <Link
            href="/"
            className={`flex h-16 items-center rounded text-base font-semibold text-white ${FOCUS_RING}`}
          >
            HMS UNTAG Samarinda
          </Link>

          <nav
            aria-label="Navigasi utama"
            className="order-last -mx-3 flex w-full pb-2 md:order-none md:mx-0 md:w-auto md:pb-0"
          >
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`flex min-h-[44px] items-center rounded-lg px-3 text-sm text-slate-300 transition-colors hover:bg-white/10 hover:text-white ${FOCUS_RING}`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex h-16 items-center">
            <UserButton />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6 sm:pt-12">
        <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
          Dashboard Anggota
        </h1>
        <p className="mt-2 text-base text-slate-400">Kelola biodata keanggotaan HMS.</p>

        {loading ? (
          <div role="status" className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
            <span className="sr-only">Memuat data...</span>
            <div className="h-80 rounded-2xl bg-white/5 motion-safe:animate-pulse" />
            <div className="h-[28rem] rounded-2xl bg-white/5 motion-safe:animate-pulse" />
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 items-start gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
            {/* Kartu anggota: ikut berubah saat formulir diisi */}
            <section
              aria-label="Pratinjau kartu anggota"
              className="overflow-hidden rounded-2xl bg-[#0f4556] lg:sticky lg:top-24"
            >
              <div className="flex items-center justify-between gap-3 px-6 pt-6 text-sm">
                <span className="font-medium text-cyan-50">Kartu Anggota</span>
                <span
                  className={`rounded-md px-2.5 py-1 font-medium ${
                    form.status === "Aktif"
                      ? "bg-cyan-200 text-cyan-950"
                      : "bg-black/25 text-cyan-50"
                  }`}
                >
                  {form.status}
                </span>
              </div>

              <div className="flex items-center gap-4 px-6 py-6 lg:block">
                {form.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={form.avatarUrl}
                    alt="Foto profil"
                    className="h-24 w-24 shrink-0 rounded-xl object-cover lg:h-32 lg:w-32"
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    className="flex h-24 w-24 shrink-0 items-center justify-center rounded-xl bg-black/20 text-4xl font-semibold text-cyan-100 lg:h-32 lg:w-32"
                  >
                    {initial || "?"}
                  </div>
                )}
                <div className="min-w-0 lg:mt-5">
                  <p className="break-words text-xl font-semibold leading-snug text-white lg:text-2xl">
                    {form.fullName || "Nama belum diisi"}
                  </p>
                  <p className="mt-1 break-words text-sm tabular-nums text-cyan-100">
                    {form.nim ? `NIM ${form.nim}` : "NIM belum diisi"}
                  </p>
                </div>
              </div>

              <dl className="grid grid-cols-2 gap-4 bg-black/20 px-6 py-4 text-sm">
                <div className="min-w-0">
                  <dt className="text-cyan-100/80">Angkatan</dt>
                  <dd className="mt-0.5 break-words font-medium tabular-nums text-white">
                    {form.batchYear || "-"}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-cyan-100/80">Divisi</dt>
                  <dd className="mt-0.5 break-words font-medium text-white">
                    {form.division || "-"}
                  </dd>
                </div>
              </dl>
            </section>

            <div className="min-w-0 space-y-6">
              <section aria-labelledby="verifikasi-judul" className={PANEL}>
                <div className="flex flex-wrap items-center justify-between gap-4 p-5 sm:px-6">
                  <div className="min-w-0">
                    <h2
                      id="verifikasi-judul"
                      className="flex items-center gap-2.5 text-base font-semibold text-white"
                    >
                      <span
                        aria-hidden="true"
                        className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                          verifiedEmail ? "bg-emerald-400" : "bg-amber-400"
                        }`}
                      />
                      {verifiedEmail ? "Email terverifikasi" : "Email belum terverifikasi"}
                    </h2>
                    <p className="mt-1 break-words text-sm text-slate-400">
                      {verifiedEmail ??
                        "Masukkan kode OTP agar biodata bisa disimpan."}
                    </p>
                  </div>
                  {verifiedEmail && (
                    <button
                      type="button"
                      onClick={() => setShowOtpBox((open) => !open)}
                      className={SECONDARY_BUTTON}
                    >
                      {showOtpBox ? "Batal" : "Verifikasi Ulang"}
                    </button>
                  )}
                </div>

                {(!verifiedEmail || showOtpBox) && (
                  <div className="border-t border-white/10 p-3 sm:p-4">
                    <OtpVerificationBox
                      defaultEmail={verifiedEmail ?? clerkEmail}
                      defaultName={clerkName}
                      purpose="verify"
                      onVerified={(email: string) => {
                        setVerifiedEmail(email.trim().toLowerCase());
                        setShowOtpBox(false);
                      }}
                    />
                  </div>
                )}
              </section>

              <form onSubmit={handleSubmit} className={PANEL}>
                <div className="space-y-6 p-5 sm:p-6">
                  <h2 className="text-lg font-semibold text-white">Biodata</h2>

                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-slate-200">Foto profil</p>
                      <p id="foto-bantuan" className="mt-1 text-sm text-slate-400">
                        JPG, PNG, atau WebP.
                      </p>
                    </div>
                    <label
                      className={`relative inline-flex min-h-[44px] items-center justify-center rounded-lg border border-white/15 px-4 text-sm font-medium text-slate-100 transition-colors focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-cyan-300 ${
                        uploading
                          ? "cursor-not-allowed opacity-60"
                          : "cursor-pointer hover:bg-white/10"
                      }`}
                    >
                      {uploading
                        ? "Mengunggah foto..."
                        : form.avatarUrl
                          ? "Ganti foto"
                          : "Unggah foto"}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        aria-describedby="foto-bantuan"
                        disabled={uploading}
                        onChange={handleAvatarUpload}
                        className="sr-only"
                      />
                    </label>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label htmlFor="fullName" className={LABEL}>
                        Nama lengkap
                      </label>
                      <input
                        id="fullName"
                        required
                        autoComplete="name"
                        value={form.fullName}
                        onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                        className={INPUT}
                      />
                    </div>

                    <div>
                      <label htmlFor="nim" className={LABEL}>
                        NIM
                      </label>
                      <input
                        id="nim"
                        required
                        autoComplete="off"
                        value={form.nim}
                        onChange={(e) => setForm({ ...form, nim: e.target.value })}
                        className={`${INPUT} tabular-nums`}
                      />
                    </div>

                    <div>
                      <label htmlFor="batchYear" className={LABEL}>
                        Angkatan
                      </label>
                      <input
                        id="batchYear"
                        inputMode="numeric"
                        value={form.batchYear}
                        onChange={(e) => setForm({ ...form, batchYear: e.target.value })}
                        placeholder="2025"
                        className={`${INPUT} tabular-nums`}
                      />
                    </div>

                    <div>
                      <label htmlFor="division" className={LABEL}>
                        Divisi
                      </label>
                      <input
                        id="division"
                        value={form.division}
                        onChange={(e) => setForm({ ...form, division: e.target.value })}
                        placeholder="Minat Bakat / PSDM"
                        className={INPUT}
                      />
                    </div>

                    <fieldset className="min-w-0">
                      <legend className={LABEL}>Status</legend>
                      <div className="grid h-12 grid-cols-2 gap-1 rounded-lg border border-white/15 bg-[#0b0e14] p-1">
                        {STATUS_OPTIONS.map((status) => (
                          <label key={status} className="relative cursor-pointer">
                            <input
                              type="radio"
                              name="status"
                              value={status}
                              checked={form.status === status}
                              onChange={() => setForm({ ...form, status })}
                              className="peer sr-only"
                            />
                            <span className="flex h-full items-center justify-center rounded-md text-sm font-medium text-slate-400 transition-colors hover:text-white peer-checked:bg-white/15 peer-checked:text-white peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-cyan-300">
                              {status}
                            </span>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  </div>

                  {notice && (
                    <div
                      role={notice.tone === "error" ? "alert" : "status"}
                      className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg border px-4 py-3 text-sm ${NOTICE_STYLES[notice.tone]}`}
                    >
                      <p className="min-w-0 break-words">{notice.text}</p>
                      {notice.tone === "success" && (
                        <Link
                          href="/"
                          className={`rounded font-medium text-white underline underline-offset-4 ${FOCUS_RING}`}
                        >
                          Kembali ke Beranda
                        </Link>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex border-t border-white/10 p-5 sm:justify-end sm:px-6">
                  <button
                    disabled={saving || uploading || !verifiedEmail}
                    type="submit"
                    className={`min-h-[48px] w-full rounded-lg bg-cyan-300 px-6 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-200 disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-slate-400 sm:w-auto ${FOCUS_RING}`}
                  >
                    {saving
                      ? "Menyimpan..."
                      : !verifiedEmail
                        ? "Verifikasi OTP Dulu untuk Simpan"
                        : "Simpan Biodata"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
