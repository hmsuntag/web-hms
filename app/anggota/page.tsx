"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth, UserButton, useUser } from "@clerk/nextjs";

type DirectoryMember = {
  id: number;
  fullName: string;
  nim: string;
  angkatan: string;
  divisi: string | null;
  status: string;
};

type Counts = {
  total: number;
  aktif: number;
  alumni: number;
};

const ADMIN_EMAIL = "hmsuntag@gmail.com";
const STATUS_TABS = ["Semua", "Aktif", "Alumni"] as const;

export default function AnggotaPage() {
  const { isSignedIn } = useAuth();
  const { user } = useUser();

  const userEmails = [
    user?.primaryEmailAddress?.emailAddress,
    ...(user?.emailAddresses?.map((e) => e.emailAddress) ?? []),
  ]
    .filter((v): v is string => Boolean(v))
    .map((v) => v.trim().toLowerCase());
  const isAdmin = isSignedIn && userEmails.includes(ADMIN_EMAIL);

  const [membersList, setMembersList] = useState<DirectoryMember[]>([]);
  const [angkatanList, setAngkatanList] = useState<string[]>([]);
  const [counts, setCounts] = useState<Counts>({ total: 0, aktif: 0, alumni: 0 });
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<(typeof STATUS_TABS)[number]>("Semua");
  const [angkatan, setAngkatan] = useState("");
  const [loading, setLoading] = useState(true);

  const [editingMember, setEditingMember] = useState<DirectoryMember | null>(null);
  const [editForm, setEditForm] = useState({
    fullName: "",
    nim: "",
    angkatan: "2025",
    divisi: "",
    status: "Aktif" as "Aktif" | "Alumni",
  });
  const [savingEdit, setSavingEdit] = useState(false);
  const [editMessage, setEditMessage] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (status !== "Semua") params.set("status", status);
    if (angkatan) params.set("angkatan", angkatan);

    setLoading(true);
    fetch(`/api/members/directory?${params.toString()}`, {
      signal: controller.signal,
      cache: "no-store",
    })
      .then(async (res) => {
        const raw = await res.text();
        if (!res.ok || !raw) return null;
        try {
          return JSON.parse(raw);
        } catch {
          return null;
        }
      })
      .then((data) => {
        if (!data) return;
        setMembersList(Array.isArray(data.members) ? data.members : []);
        setAngkatanList(Array.isArray(data.angkatanList) ? data.angkatanList : []);
        if (data.counts) setCounts(data.counts);
      })
      .catch((err) => {
        if (err?.name !== "AbortError") console.error(err);
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [query, status, angkatan, refreshTick]);

  function openEditModal(member: DirectoryMember) {
    setEditingMember(member);
    setEditForm({
      fullName: member.fullName,
      nim: member.nim,
      angkatan: String(member.angkatan || "2025"),
      divisi: member.divisi || "",
      status: member.status === "Alumni" ? "Alumni" : "Aktif",
    });
    setEditMessage(null);
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingMember || !isAdmin) return;

    setSavingEdit(true);
    setEditMessage(null);

    try {
      const res = await fetch(`/api/members/${editingMember.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: editForm.fullName.trim(),
          nim: editForm.nim.trim(),
          batchYear: editForm.angkatan.trim(),
          angkatan: editForm.angkatan.trim(),
          division: editForm.divisi.trim() || null,
          divisi: editForm.divisi.trim() || null,
          status: editForm.status,
        }),
      });

      const raw = await res.text();
      let data: { error?: string; message?: string } = {};
      if (raw) {
        try {
          data = JSON.parse(raw);
        } catch {
          data = { error: raw };
        }
      }

      if (!res.ok) {
        setEditMessage(data.error ?? `Gagal memperbarui anggota (HTTP ${res.status}).`);
        return;
      }

      setEditingMember(null);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      setEditMessage(err instanceof Error ? err.message : "Kesalahan jaringan.");
    } finally {
      setSavingEdit(false);
    }
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#060913] px-4 py-8 text-slate-100 sm:px-6">
      <style>{`
        @keyframes hmsFadeUp {
          from {
            opacity: 0;
            transform: translateY(18px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes hmsFloatSlow {
          0%, 100% {
            transform: translate3d(0, 0, 0) scale(1);
          }
          50% {
            transform: translate3d(0, -18px, 0) scale(1.04);
          }
        }
        @keyframes hmsPulseRing {
          0%, 100% {
            opacity: 0.55;
            transform: scale(1);
          }
          50% {
            opacity: 1;
            transform: scale(1.35);
          }
        }
        .hms-fade-up {
          animation: hmsFadeUp 0.65s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .hms-float {
          animation: hmsFloatSlow 11s ease-in-out infinite;
        }
        .hms-pulse-dot {
          animation: hmsPulseRing 2.6s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .hms-fade-up,
          .hms-float,
          .hms-pulse-dot {
            animation: none !important;
          }
        }
      `}</style>

      {/* Multi-layered editorial ambient mesh */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="hms-float absolute -top-44 left-1/2 h-[26rem] w-[52rem] -translate-x-1/2 rounded-full bg-gradient-to-r from-cyan-500/18 via-indigo-500/18 to-fuchsia-500/12 blur-3xl" />
        <div
          className="hms-float absolute -bottom-24 -right-16 h-80 w-80 rounded-full bg-emerald-500/12 blur-3xl"
          style={{ animationDelay: "-4s" }}
        />
        <div
          className="absolute inset-0 opacity-[0.08]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, rgba(148,163,184,0.65) 1px, transparent 0)",
            backgroundSize: "24px 24px",
          }}
        />
      </div>

      <div className="relative mx-auto max-w-5xl space-y-6">
        <header className="hms-fade-up relative overflow-hidden rounded-3xl border border-white/10 bg-slate-900/60 p-5 shadow-2xl shadow-black/40 backdrop-blur-xl">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/60 to-transparent"
          />
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/25 bg-cyan-500/10 px-3 py-0.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-cyan-200">
                <span className="hms-pulse-dot h-1.5 w-1.5 rounded-full bg-cyan-400" />
                HMS UNTAG Samarinda
              </div>
              <h1 className="bg-gradient-to-r from-white via-slate-100 to-cyan-200 bg-clip-text text-xl font-bold tracking-tight text-transparent sm:text-2xl">
                Direktori Anggota & Alumni HMS
              </h1>
              <p className="text-xs text-slate-400 sm:text-sm">
                Pencarian data anggota aktif dan alumni Teknik Sipil UNTAG Samarinda
              </p>
            </div>

            <nav className="flex flex-wrap items-center gap-1 rounded-2xl border border-white/10 bg-slate-950/65 p-1 text-xs sm:text-sm">
              <Link
                href="/"
                className="rounded-xl px-3 py-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                Beranda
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
              {isSignedIn ? (
                <>
                  <Link
                    href="/dashboard"
                    className="rounded-xl px-3 py-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
                  >
                    Dashboard
                  </Link>
                  <div className="ml-0.5 flex items-center rounded-full border border-cyan-400/30 bg-slate-900 p-0.5">
                    <UserButton />
                  </div>
                </>
              ) : (
                <Link
                  href="/dashboard"
                  className="rounded-xl bg-gradient-to-r from-cyan-500 via-sky-500 to-indigo-500 px-3.5 py-1.5 font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-110 active:scale-[0.98]"
                >
                  Portal Anggota
                </Link>
              )}
            </nav>
          </div>
        </header>

        <section
          className="hms-fade-up grid grid-cols-1 gap-3.5 sm:grid-cols-3"
          style={{ animationDelay: "90ms" }}
        >
          <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-slate-900/60 p-5 shadow-xl shadow-black/25 backdrop-blur-xl transition duration-300 hover:-translate-y-0.5 hover:border-cyan-400/30">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
              Total Terdata
            </p>
            <p className="mt-1.5 text-3xl font-bold tracking-tight text-white">
              {counts.total}
            </p>
          </div>
          <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-slate-900/60 p-5 shadow-xl shadow-black/25 backdrop-blur-xl transition duration-300 hover:-translate-y-0.5 hover:border-emerald-400/35">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
              Anggota Aktif
            </p>
            <p className="mt-1.5 text-3xl font-bold tracking-tight text-emerald-300">
              {counts.aktif}
            </p>
          </div>
          <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-slate-900/60 p-5 shadow-xl shadow-black/25 backdrop-blur-xl transition duration-300 hover:-translate-y-0.5 hover:border-sky-400/35">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
              Alumni
            </p>
            <p className="mt-1.5 text-3xl font-bold tracking-tight text-sky-300">
              {counts.alumni}
            </p>
          </div>
        </section>

        <section
          className="hms-fade-up flex flex-col gap-3 rounded-3xl border border-white/10 bg-slate-900/60 p-4 shadow-xl shadow-black/25 backdrop-blur-xl md:flex-row md:items-center"
          style={{ animationDelay: "160ms" }}
        >
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama, NIM, angkatan, atau divisi..."
            className="flex-1 rounded-2xl border border-white/10 bg-slate-950/75 px-4 py-2.5 text-sm text-white placeholder:text-slate-500 outline-none transition focus:border-cyan-400/70 focus:ring-4 focus:ring-cyan-500/15"
          />
          <select
            value={angkatan}
            onChange={(e) => setAngkatan(e.target.value)}
            className="rounded-2xl border border-white/10 bg-slate-950/75 px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-cyan-400/70 focus:ring-4 focus:ring-cyan-500/15"
          >
            <option value="">Semua Angkatan</option>
            {angkatanList.map((yr) => (
              <option key={yr} value={yr}>
                Angkatan {yr}
              </option>
            ))}
          </select>
          <div className="flex flex-wrap gap-1.5 rounded-2xl border border-white/10 bg-slate-950/65 p-1">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatus(tab)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  status === tab
                    ? "bg-gradient-to-r from-cyan-500 to-indigo-500 text-slate-950 shadow-md shadow-cyan-500/20"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </section>

        {loading ? (
          <div className="rounded-3xl border border-white/10 bg-slate-900/55 p-6 backdrop-blur-xl">
            <div className="flex items-center gap-3">
              <span className="h-2.5 w-2.5 animate-ping rounded-full bg-cyan-400" />
              <p className="text-sm text-slate-300">Memuat data anggota & alumni...</p>
            </div>
          </div>
        ) : membersList.length === 0 ? (
          <div className="rounded-3xl border border-white/10 bg-slate-900/55 p-6 text-sm text-slate-400 backdrop-blur-xl">
            Tidak ada data anggota atau alumni yang cocok dengan filter.
          </div>
        ) : (
          <div
            className="hms-fade-up overflow-x-auto rounded-3xl border border-white/10 bg-slate-900/65 shadow-2xl shadow-black/35 backdrop-blur-xl"
            style={{ animationDelay: "220ms" }}
          >
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/10 bg-slate-950/55 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">Nama Lengkap</th>
                  <th className="px-5 py-3.5">NIM</th>
                  <th className="px-5 py-3.5">Angkatan</th>
                  <th className="px-5 py-3.5">Divisi</th>
                  <th className="px-5 py-3.5">Status</th>
                  {isAdmin && <th className="px-5 py-3.5 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {membersList.map((m) => (
                  <tr
                    key={m.id}
                    className="transition duration-200 hover:bg-cyan-500/[0.06]"
                  >
                    <td className="px-5 py-3.5 font-medium text-white">{m.fullName}</td>
                    <td className="px-5 py-3.5 font-mono text-xs text-cyan-200/90">
                      {m.nim}
                    </td>
                    <td className="px-5 py-3.5 text-slate-300">{m.angkatan}</td>
                    <td className="px-5 py-3.5 text-slate-300">
                      {m.divisi || "Anggota Biasa"}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          m.status === "Alumni"
                            ? "border border-sky-400/30 bg-sky-500/15 text-sky-200"
                            : "border border-emerald-400/30 bg-emerald-500/15 text-emerald-200"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            m.status === "Alumni" ? "bg-sky-400" : "bg-emerald-400"
                          }`}
                        />
                        {m.status}
                      </span>
                    </td>
                    {isAdmin && (
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => openEditModal(m)}
                          className="rounded-xl border border-cyan-400/35 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-100 transition hover:bg-cyan-500/25 active:scale-[0.98]"
                        >
                          Edit Anggota
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {isAdmin && editingMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-white/15 bg-slate-900/95 p-6 shadow-2xl">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/70 to-transparent"
            />
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-cyan-300">
                  Admin Panel · {ADMIN_EMAIL}
                </p>
                <h2 className="text-lg font-bold text-white">Edit Data Anggota</h2>
              </div>
              <button
                type="button"
                onClick={() => setEditingMember(null)}
                className="rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-300 transition hover:bg-white/15 hover:text-white"
              >
                Tutup
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.15em] text-slate-400">
                  Nama Lengkap
                </label>
                <input
                  required
                  value={editForm.fullName}
                  onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                  className="w-full rounded-2xl border border-white/10 bg-slate-950/80 px-4 py-2.5 text-sm text-white outline-none transition focus:border-cyan-400/70 focus:ring-4 focus:ring-cyan-500/15"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.15em] text-slate-400">
                  NIM
                </label>
                <input
                  required
                  value={editForm.nim}
                  onChange={(e) => setEditForm({ ...editForm, nim: e.target.value })}
                  className="w-full rounded-2xl border border-white/10 bg-slate-950/80 px-4 py-2.5 text-sm text-white outline-none transition focus:border-cyan-400/70 focus:ring-4 focus:ring-cyan-500/15"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.15em] text-slate-400">
                    Angkatan
                  </label>
                  <input
                    required
                    value={editForm.angkatan}
                    onChange={(e) => setEditForm({ ...editForm, angkatan: e.target.value })}
                    className="w-full rounded-2xl border border-white/10 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-cyan-400/70 focus:ring-4 focus:ring-cyan-500/15"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.15em] text-slate-400">
                    Divisi
                  </label>
                  <input
                    value={editForm.divisi}
                    onChange={(e) => setEditForm({ ...editForm, divisi: e.target.value })}
                    placeholder="Anggota Biasa"
                    className="w-full rounded-2xl border border-white/10 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-600 outline-none transition focus:border-cyan-400/70 focus:ring-4 focus:ring-cyan-500/15"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.15em] text-slate-400">
                    Status
                  </label>
                  <select
                    value={editForm.status}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        status: e.target.value === "Alumni" ? "Alumni" : "Aktif",
                      })
                    }
                    className="w-full rounded-2xl border border-white/10 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-cyan-400/70 focus:ring-4 focus:ring-cyan-500/15"
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Alumni">Alumni</option>
                  </select>
                </div>
              </div>

              {editMessage && (
                <p className="rounded-2xl border border-rose-400/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
                  {editMessage}
                </p>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingMember(null)}
                  className="rounded-2xl border border-white/10 bg-white/5 px-4 py-2.5 text-xs font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="rounded-2xl bg-gradient-to-r from-cyan-500 via-sky-500 to-indigo-500 px-5 py-2.5 text-xs font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-110 disabled:opacity-50"
                >
                  {savingEdit ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}