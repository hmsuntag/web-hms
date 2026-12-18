"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth, UserButton } from "@clerk/nextjs";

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

const STATUS_TABS = ["Semua", "Aktif", "Alumni"] as const;

export default function AnggotaPage() {
  const { isSignedIn } = useAuth();
  const [membersList, setMembersList] = useState<DirectoryMember[]>([]);
  const [angkatanList, setAngkatanList] = useState<string[]>([]);
  const [counts, setCounts] = useState<Counts>({ total: 0, aktif: 0, alumni: 0 });
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<(typeof STATUS_TABS)[number]>("Semua");
  const [angkatan, setAngkatan] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (status !== "Semua") params.set("status", status);
    if (angkatan) params.set("angkatan", angkatan);

    setLoading(true);
    fetch(`/api/members/directory?${params.toString()}`, {
      signal: controller.signal,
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
  }, [query, status, angkatan]);

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-6">
      <div className="max-w-5xl mx-auto space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h1 className="text-2xl font-semibold">Direktori Anggota & Alumni HMS</h1>
            <p className="text-sm text-slate-400">
              Pencarian data anggota aktif dan alumni Teknik Sipil UNTAG Samarinda
            </p>
          </div>
          <nav className="flex items-center gap-4 text-sm">
            <Link href="/" className="text-slate-300 hover:text-white">
              Beranda
            </Link>
            <Link href="/berita" className="text-slate-300 hover:text-white">
              Berita
            </Link>
            <Link href="/struktur" className="text-slate-300 hover:text-white">
              Struktur
            </Link>
            {isSignedIn ? (
              <>
                <Link href="/dashboard" className="text-slate-300 hover:text-white">
                  Dashboard
                </Link>
                <UserButton />
              </>
            ) : (
              <Link
                href="/dashboard"
                className="rounded-lg bg-blue-600 hover:bg-blue-500 px-3 py-1.5 font-medium text-white"
              >
                Portal Anggota
              </Link>
            )}
          </nav>
        </header>

        <section className="grid grid-cols-3 gap-3">
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
            <p className="text-xs text-slate-400">Total Terdata</p>
            <p className="text-2xl font-bold mt-1">{counts.total}</p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
            <p className="text-xs text-slate-400">Anggota Aktif</p>
            <p className="text-2xl font-bold text-emerald-400 mt-1">{counts.aktif}</p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
            <p className="text-xs text-slate-400">Alumni</p>
            <p className="text-2xl font-bold text-blue-400 mt-1">{counts.alumni}</p>
          </div>
        </section>

        <section className="flex flex-col md:flex-row gap-3">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama, NIM, angkatan, atau divisi..."
            className="flex-1 rounded-lg bg-slate-900 border border-slate-800 px-3.5 py-2 text-sm"
          />
          <select
            value={angkatan}
            onChange={(e) => setAngkatan(e.target.value)}
            className="rounded-lg bg-slate-900 border border-slate-800 px-3 py-2 text-sm"
          >
            <option value="">Semua Angkatan</option>
            {angkatanList.map((yr) => (
              <option key={yr} value={yr}>
                Angkatan {yr}
              </option>
            ))}
          </select>
          <div className="flex gap-1.5">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatus(tab)}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium border ${
                  status === tab
                    ? "bg-blue-600 border-blue-500 text-white"
                    : "bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </section>

        {loading ? (
          <p className="text-sm text-slate-400">Memuat data anggota & alumni...</p>
        ) : membersList.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-6 text-sm text-slate-400">
            Tidak ada data anggota atau alumni yang cocok dengan filter.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-800 text-xs uppercase text-slate-400">
                <tr>
                  <th className="px-4 py-3">Nama Lengkap</th>
                  <th className="px-4 py-3">NIM</th>
                  <th className="px-4 py-3">Angkatan</th>
                  <th className="px-4 py-3">Divisi</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {membersList.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-medium">{m.fullName}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-300">{m.nim}</td>
                    <td className="px-4 py-3 text-slate-300">{m.angkatan}</td>
                    <td className="px-4 py-3 text-slate-300">{m.divisi || "Anggota Biasa"}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          m.status === "Alumni"
                            ? "bg-blue-500/15 text-blue-300 border border-blue-500/30"
                            : "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                        }`}
                      >
                        {m.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}
