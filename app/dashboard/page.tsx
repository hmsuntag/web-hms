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
    <main className="relative min-h-screen overflow-hidden bg-[#060913] text-slate-100 px-4 py-8 sm:px-6">
      {/* Multi-layered editorial ambient mesh */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/2 h-96 w-[48rem] -translate-x-1/2 rounded-full bg-gradient-to-r from-cyan-500/15 via-indigo-500/15 to-fuchsia-500/10 blur-3xl" />
        <div className="absolute bottom-[-8rem] right-[-6rem] h-80 w-80 rounded-full bg-emerald-500/10 blur-3xl" />
        <div
          className="absolute inset-0 opacity-[0.08]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, rgba(148,163,184,0.6) 1px, transparent 0)",
            backgroundSize: "24px 24px",
          }}
        />
      </div>

      <div className="relative mx-auto max-w-2xl space-y-6">
        <header className="group relative overflow-hidden rounded-3xl border border-white/10 bg-slate-900/60 p-5 shadow-2xl shadow-black/40 backdrop-blur-xl">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/60 to-transparent"
          />
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-500/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-cyan-300">
                <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
                HMS UNTAG Samarinda
              </div>
              <h1 className="bg-gradient-to-r from-white via-slate-100 to-cyan-200 bg-clip-text text-xl sm:text-2xl font-semibold tracking-tight text-transparent">
                Dashboard Anggota HMS
              </h1>
              <p className="text-xs sm:text-sm text-slate-400">Kelola biodata keanggotaan</p>
            </div>

            <nav className="flex flex-wrap items-center gap-1 rounded-2xl border border-white/10 bg-slate-950/60 p-1 text-xs sm:text-sm">
              <Link
                href="/"
                className="rounded-xl px-3 py-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                Beranda
              </Link>
              <Link
                href="/anggota"
                className="rounded-xl px-3 py-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                Anggota
              </Link>
              <Link
                href="/berita"
                className="rounded-xl px-3 py-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                Berita
              </Link>
              <Link
                href="/struktur"
                className="rounded-xl px-3 py-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                Struktur
              </Link>
              <div className="ml-0.5 flex items-center rounded-full border border-cyan-400/30 bg-slate-900 p-0.5">
                <UserButton />
              </div>
            </nav>
          </div>
        </header>

        {loading ? (
          <div className="rounded-3xl border border-white/10 bg-slate-900/55 p-6 backdrop-blur-xl">
            <div className="flex items-center gap-3">
              <span className="h-2.5 w-2.5 animate-ping rounded-full bg-cyan-400" />
              <p className="text-sm text-slate-300">Memuat data...</p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {verifiedEmail && !showOtpBox ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-400/25 bg-gradient-to-r from-emerald-500/15 via-teal-500/10 to-slate-900/70 px-4 py-3.5 text-xs shadow-lg shadow-emerald-950/30 backdrop-blur-md">
                <span className="flex items-center gap-2.5 text-emerald-200">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.95)]" />
                  Status Akun: <strong className="text-white">Verified ({verifiedEmail})</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setShowOtpBox(true)}
                  className="rounded-xl border border-emerald-300/30 bg-emerald-500/15 px-3 py-1.5 text-[11px] font-medium text-emerald-100 transition hover:bg-emerald-500/25"
                >
                  Verifikasi Ulang
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between rounded-2xl border border-amber-400/25 bg-gradient-to-r from-amber-500/15 via-orange-500/10 to-slate-900/70 px-4 py-3.5 text-xs backdrop-blur-md">
                  <span className="flex items-center gap-2.5 text-amber-200">
                    <span className="h-2 w-2 rounded-full bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.8)]" />
                    Status Akun: <strong className="text-white">Belum Verified</strong>
                  </span>
                  {verifiedEmail && (
                    <button
                      type="button"
                      onClick={() => setShowOtpBox(false)}
                      className="rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] text-slate-100 transition hover:bg-white/20"
                    >
                      Batal
                    </button>
                  )}
                </div>

                <div className="rounded-3xl border border-white/10 bg-slate-900/55 p-1.5 backdrop-blur-xl">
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
              className="relative overflow-hidden space-y-5 rounded-3xl border border-white/10 bg-slate-900/65 p-6 shadow-2xl shadow-black/40 backdrop-blur-xl"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-24 -top-24 h-56 w-56 rounded-full bg-indigo-500/15 blur-3xl"
              />

              <div className="relative flex flex-wrap items-center gap-4 rounded-2xl border border-white/10 bg-gradient-to-br from-slate-950/90 to-slate-900/60 p-4">
                {form.avatarUrl ? (
                  <img
                    src={form.avatarUrl}
                    alt="Foto profil"
                    className="h-16 w-16 rounded-2xl object-cover ring-2 ring-cyan-400/50 border border-white/15"
                  />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-dashed border-cyan-400/35 bg-gradient-to-br from-cyan-500/10 to-indigo-500/10 text-xs font-medium text-cyan-200">
                    Foto
                  </div>
                )}
                <div className="space-y-1.5">
                  <label className="block text-sm font-medium text-white">
                    Foto Profil (R2)
                  </label>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={uploading}
                    onChange={handleAvatarUpload}
                    className="text-xs text-slate-300 file:mr-3 file:cursor-pointer file:rounded-xl file:border file:border-cyan-400/30 file:bg-cyan-500/15 file:px-3.5 file:py-1.5 file:text-xs file:font-medium file:text-cyan-100 hover:file:bg-cyan-500/25 transition"
                  />
                  {uploading && (
                    <p className="text-xs text-cyan-300">Mengunggah foto...</p>
                  )}
                </div>
              </div>

              <div className="relative space-y-4">
                <div className="group">
                  <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400 transition group-focus-within:text-cyan-300">
                    Nama Lengkap
                  </label>
                  <input
                    required
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    className="w-full rounded-2xl border border-white/10 bg-slate-950/75 px-4 py-2.5 text-sm text-white outline-none transition focus:border-cyan-400/70 focus:bg-slate-950 focus:ring-4 focus:ring-cyan-500/15"
                  />
                </div>

                <div className="group">
                  <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400 transition group-focus-within:text-cyan-300">
                    NIM
                  </label>
                  <input
                    required
                    value={form.nim}
                    onChange={(e) => setForm({ ...form, nim: e.target.value })}
                    className="w-full rounded-2xl border border-white/10 bg-slate-950/75 px-4 py-2.5 text-sm text-white outline-none transition focus:border-cyan-400/70 focus:bg-slate-950 focus:ring-4 focus:ring-cyan-500/15"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                  <div className="group">
                    <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400 transition group-focus-within:text-cyan-300">
                      Angkatan
                    </label>
                    <input
                      value={form.batchYear}
                      onChange={(e) => setForm({ ...form, batchYear: e.target.value })}
                      placeholder="2025"
                      className="w-full rounded-2xl border border-white/10 bg-slate-950/75 px-4 py-2.5 text-sm text-white placeholder:text-slate-600 outline-none transition focus:border-cyan-400/70 focus:bg-slate-950 focus:ring-4 focus:ring-cyan-500/15"
                    />
                  </div>
                  <div className="group">
                    <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400 transition group-focus-within:text-cyan-300">
                      Divisi
                    </label>
                    <input
                      value={form.division}
                      onChange={(e) => setForm({ ...form, division: e.target.value })}
                      placeholder="Minat Bakat / PSDM"
                      className="w-full rounded-2xl border border-white/10 bg-slate-950/75 px-4 py-2.5 text-sm text-white placeholder:text-slate-600 outline-none transition focus:border-cyan-400/70 focus:bg-slate-950 focus:ring-4 focus:ring-cyan-500/15"
                    />
                  </div>
                  <div className="group">
                    <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400 transition group-focus-within:text-cyan-300">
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
                      className="w-full rounded-2xl border border-white/10 bg-slate-950/75 px-4 py-2.5 text-sm text-white outline-none transition focus:border-cyan-400/70 focus:bg-slate-950 focus:ring-4 focus:ring-cyan-500/15"
                    >
                      <option value="Aktif">Aktif</option>
                      <option value="Alumni">Alumni</option>
                    </select>
                  </div>
                </div>
              </div>

              {message && (
                <div className="relative flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3">
                  <p className="text-sm text-emerald-200">{message}</p>
                  <Link
                    href="/"
                    className="rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-white/20"
                  >
                    Kembali ke Beranda
                  </Link>
                </div>
              )}

              <button
                disabled={saving || uploading || !verifiedEmail}
                type="submit"
                className="relative w-full rounded-2xl bg-gradient-to-r from-cyan-500 via-sky-500 to-indigo-500 py-3 text-sm font-semibold text-slate-950 shadow-xl shadow-cyan-500/20 transition hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none"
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