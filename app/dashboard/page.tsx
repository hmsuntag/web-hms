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
  const [message, setMessage] = useState<string | null>(null);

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
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setMessage(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "avatars");

      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const raw = await res.text();
      const data = raw ? JSON.parse(raw) : {};
      if (!res.ok || !data.url) {
        setMessage(data.error ?? `Gagal upload foto (HTTP ${res.status}).`);
      } else {
        setForm((prev) => ({ ...prev, avatarUrl: data.url }));
        setMessage("Foto terunggah ke R2. Klik Simpan Biodata untuk menyimpan.");
      }
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Kesalahan saat upload.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!verifiedEmail) {
      setMessage("Verifikasi OTP email terlebih dahulu sebelum menyimpan biodata.");
      return;
    }

    setSaving(true);
    setMessage(null);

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
        setMessage(data.error ?? `Gagal menyimpan (HTTP ${res.status}).`);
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
        setMessage("Biodata dan status verifikasi tersimpan.");
        router.refresh();
      }
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Kesalahan jaringan.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-slate-950 text-slate-100 px-4 py-8 sm:px-6">
      {/* Subtle ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/2 h-80 w-[44rem] -translate-x-1/2 rounded-full bg-sky-500/10 blur-3xl"
      />

      <div className="relative mx-auto max-w-2xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800/80 bg-slate-900/65 px-5 py-4 backdrop-blur-md shadow-lg shadow-black/20">
          <div className="space-y-0.5">
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-sky-400/90">
              HMS UNTAG Samarinda
            </p>
            <h1 className="text-xl font-semibold tracking-tight text-white">
              Dashboard Anggota HMS
            </h1>
            <p className="text-xs sm:text-sm text-slate-400">Kelola biodata keanggotaan</p>
          </div>
          <nav className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-sm">
            <Link
              href="/"
              className="rounded-lg px-3 py-1.5 text-slate-300 transition hover:bg-slate-800/80 hover:text-white"
            >
              Beranda
            </Link>
            <Link
              href="/anggota"
              className="rounded-lg px-3 py-1.5 text-slate-300 transition hover:bg-slate-800/80 hover:text-white"
            >
              Anggota
            </Link>
            <Link
              href="/berita"
              className="rounded-lg px-3 py-1.5 text-slate-300 transition hover:bg-slate-800/80 hover:text-white"
            >
              Berita
            </Link>
            <Link
              href="/struktur"
              className="rounded-lg px-3 py-1.5 text-slate-300 transition hover:bg-slate-800/80 hover:text-white"
            >
              Struktur
            </Link>
            <div className="ml-1 flex items-center rounded-full border border-slate-700/70 bg-slate-950/60 p-0.5">
              <UserButton />
            </div>
          </nav>
        </header>

        {loading ? (
          <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-6 backdrop-blur-sm">
            <div className="flex items-center gap-3">
              <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-sky-400" />
              <p className="text-sm text-slate-400">Memuat data...</p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {verifiedEmail && !showOtpBox ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/30 bg-gradient-to-r from-emerald-950/50 via-emerald-950/30 to-slate-900/60 px-4 py-3.5 text-xs shadow-sm">
                <span className="flex items-center gap-2 text-emerald-300">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
                  Status Akun: <strong>Verified ({verifiedEmail})</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setShowOtpBox(true)}
                  className="rounded-lg border border-emerald-400/30 bg-emerald-900/25 px-3 py-1.5 text-[11px] font-medium text-emerald-200 transition hover:bg-emerald-900/50"
                >
                  Verifikasi Ulang
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between rounded-2xl border border-amber-500/25 bg-gradient-to-r from-amber-950/35 to-slate-900/70 px-4 py-3.5 text-xs">
                  <span className="flex items-center gap-2 text-amber-300">
                    <span className="h-2 w-2 rounded-full bg-amber-400" />
                    Status Akun: <strong>Belum Verified</strong>
                  </span>
                  {verifiedEmail && (
                    <button
                      type="button"
                      onClick={() => setShowOtpBox(false)}
                      className="rounded-lg border border-slate-700 bg-slate-800/70 px-3 py-1.5 text-[11px] text-slate-200 transition hover:bg-slate-700"
                    >
                      Batal
                    </button>
                  )}
                </div>

                <div className="rounded-2xl border border-slate-800/80 bg-slate-900/50 p-1 backdrop-blur-sm">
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
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              className="space-y-5 rounded-2xl border border-slate-800/90 bg-slate-900/75 p-6 shadow-xl shadow-black/25 backdrop-blur-md"
            >
              <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-800/80 bg-slate-950/50 p-4">
                {form.avatarUrl ? (
                  <img
                    src={form.avatarUrl}
                    alt="Foto profil"
                    className="h-16 w-16 rounded-full object-cover ring-2 ring-sky-500/40 border border-slate-700"
                  />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-full border border-dashed border-slate-700 bg-slate-900 text-xs font-medium text-slate-400">
                    Foto
                  </div>
                )}
                <div className="space-y-1.5">
                  <label className="block text-sm font-medium text-slate-200">
                    Foto Profil (R2)
                  </label>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={uploading}
                    onChange={handleAvatarUpload}
                    className="text-xs text-slate-300 file:mr-3 file:cursor-pointer file:rounded-lg file:border file:border-slate-700 file:bg-slate-800 file:px-3.5 py-1.5 file:text-xs file:font-medium file:text-slate-100 hover:file:bg-slate-700 transition"
                  />
                  {uploading && (
                    <p className="text-xs text-sky-400">Mengunggah foto...</p>
                  )}
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400">
                    Nama Lengkap
                  </label>
                  <input
                    required
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    className="w-full rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-2.5 text-sm text-slate-100 outline-none transition focus:border-sky-500/70 focus:ring-2 focus:ring-sky-500/20"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400">
                    NIM
                  </label>
                  <input
                    required
                    value={form.nim}
                    onChange={(e) => setForm({ ...form, nim: e.target.value })}
                    className="w-full rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-2.5 text-sm text-slate-100 outline-none transition focus:border-sky-500/70 focus:ring-2 focus:ring-sky-500/20"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400">
                      Angkatan
                    </label>
                    <input
                      value={form.batchYear}
                      onChange={(e) => setForm({ ...form, batchYear: e.target.value })}
                      placeholder="2025"
                      className="w-full rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 outline-none transition focus:border-sky-500/70 focus:ring-2 focus:ring-sky-500/20"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400">
                      Divisi
                    </label>
                    <input
                      value={form.division}
                      onChange={(e) => setForm({ ...form, division: e.target.value })}
                      placeholder="Minat Bakat / PSDM"
                      className="w-full rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 outline-none transition focus:border-sky-500/70 focus:ring-2 focus:ring-sky-500/20"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400">
                      Status
                    </label>
                    <select
                      value={form.status}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          status: e.target.value === "Alumni" ? "Alumni" : "Aktif",
                        })
                      }
                      className="w-full rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-2.5 text-sm text-slate-100 outline-none transition focus:border-sky-500/70 focus:ring-2 focus:ring-sky-500/20"
                    >
                      <option value="Aktif">Aktif</option>
                      <option value="Alumni">Alumni</option>
                    </select>
                  </div>
                </div>
              </div>

              {message && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/25 bg-emerald-950/25 px-4 py-3">
                  <p className="text-sm text-emerald-300">{message}</p>
                  <Link
                    href="/"
                    className="rounded-lg border border-slate-700 bg-slate-800/90 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
                  >
                    Kembali ke Beranda
                  </Link>
                </div>
              )}

              <button
                disabled={saving || uploading || !verifiedEmail}
                type="submit"
                className="w-full rounded-xl bg-gradient-to-r from-sky-600 to-blue-600 py-2.5 text-sm font-medium text-white shadow-lg shadow-sky-950/60 transition hover:from-sky-500 hover:to-blue-500 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
              >
                {saving
                  ? "Menyimpan..."
                  : !verifiedEmail
                    ? "Verifikasi OTP Dulu untuk Simpan"
                    : "Simpan Biodata"}
              </button>
            </form>
          </div>
        )}
      </div>
    </main>
  );
}