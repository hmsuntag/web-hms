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
    <main className="min-h-screen bg-slate-950 text-slate-100 p-6">
      <div className="max-w-2xl mx-auto space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h1 className="text-xl font-semibold">Dashboard Anggota HMS</h1>
            <p className="text-sm text-slate-400">Kelola biodata keanggotaan</p>
          </div>
          <nav className="flex flex-wrap items-center gap-4 text-sm">
            <Link href="/" className="text-slate-300 hover:text-white">
              Beranda
            </Link>
            <Link href="/anggota" className="text-slate-300 hover:text-white">
              Anggota
            </Link>
            <Link href="/berita" className="text-slate-300 hover:text-white">
              Berita
            </Link>
            <Link href="/struktur" className="text-slate-300 hover:text-white">
              Struktur
            </Link>
            <UserButton />
          </nav>
        </header>

        {loading ? (
          <p className="text-sm text-slate-400">Memuat data...</p>
        ) : (
          <div className="space-y-4">
            {verifiedEmail && !showOtpBox ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/30 bg-emerald-950/30 px-4 py-3 text-xs">
                <span className="text-emerald-300">
                  Status Akun: <strong>Verified ({verifiedEmail})</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setShowOtpBox(true)}
                  className="rounded-lg border border-emerald-500/30 px-2.5 py-1 text-[11px] text-emerald-200 hover:bg-emerald-900/40"
                >
                  Verifikasi Ulang
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-3 text-xs">
                  <span className="text-amber-300">
                    Status Akun: <strong>Belum Verified</strong>
                  </span>
                  {verifiedEmail && (
                    <button
                      type="button"
                      onClick={() => setShowOtpBox(false)}
                      className="rounded-lg border border-slate-700 px-2.5 py-1 text-[11px] text-slate-300 hover:bg-slate-800"
                    >
                      Batal
                    </button>
                  )}
                </div>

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

            <form
              onSubmit={handleSubmit}
              className="space-y-4 bg-slate-900 p-5 rounded-xl border border-slate-800"
            >
              <div className="flex items-center gap-4">
                {form.avatarUrl ? (
                  <img
                    src={form.avatarUrl}
                    alt="Foto profil"
                    className="w-16 h-16 rounded-full object-cover border border-slate-700"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-xs text-slate-400">
                    Foto
                  </div>
                )}
                <div className="space-y-1">
                  <label className="block text-sm font-medium">Foto Profil (R2)</label>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={uploading}
                    onChange={handleAvatarUpload}
                    className="text-xs text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-800 file:px-3 file:py-1.5 file:text-xs file:text-slate-100 hover:file:bg-slate-700"
                  />
                  {uploading && (
                    <p className="text-xs text-blue-400">Mengunggah foto...</p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm mb-1">Nama Lengkap</label>
                <input
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm mb-1">NIM</label>
                <input
                  required
                  value={form.nim}
                  onChange={(e) => setForm({ ...form, nim: e.target.value })}
                  className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-sm mb-1">Angkatan</label>
                  <input
                    value={form.batchYear}
                    onChange={(e) => setForm({ ...form, batchYear: e.target.value })}
                    placeholder="2025"
                    className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm mb-1">Divisi</label>
                  <input
                    value={form.division}
                    onChange={(e) => setForm({ ...form, division: e.target.value })}
                    placeholder="Minat Bakat / PSDM"
                    className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm mb-1">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        status: e.target.value === "Alumni" ? "Alumni" : "Aktif",
                      })
                    }
                    className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Alumni">Alumni</option>
                  </select>
                </div>
              </div>

              {message && (
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <p className="text-sm text-emerald-400">{message}</p>
                  <Link
                    href="/"
                    className="text-xs rounded-lg bg-slate-800 hover:bg-slate-700 px-3 py-1.5 text-slate-200"
                  >
                    Kembali ke Beranda
                  </Link>
                </div>
              )}

              <button
                disabled={saving || uploading || !verifiedEmail}
                type="submit"
                className="w-full rounded-lg bg-blue-600 hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50 py-2 text-sm font-medium"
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