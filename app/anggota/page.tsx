"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { UserButton, useUser } from "@clerk/nextjs";

type DirectoryMember = {
  id: number;
  fullName: string;
  nim?: string;
  angkatan: string;
  divisi: string | null;
  status: string;
};

type Counts = { total: number; aktif: number; alumni: number };

type Directory = {
  members: DirectoryMember[];
  angkatanList: string[];
  counts: Counts;
};

type Notice = { tone: "success" | "info" | "error"; text: string };

type Draft = {
  id: number;
  fullName: string;
  nim: string;
  angkatan: string;
  divisi: string;
  status: "Aktif" | "Alumni";
};

type SortKey = "fullName" | "nim" | "angkatan" | "divisi" | "status";

// Hanya mengatur tombol yang terlihat. Izin sebenarnya wajib diperiksa di server.
const ADMIN_EMAIL = "hmsuntag@gmail.com";

const STATUS_TABS = ["Semua", "Aktif", "Alumni"] as const;
const PAGE_SIZE = 50;

const NAV_LINKS = [
  { href: "/anggota", label: "Anggota" },
  { href: "/berita", label: "Berita" },
  { href: "/struktur", label: "Struktur" },
];

const FOCUS_RING =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300";

const PANEL =
  "rounded-2xl border border-white/15 bg-white/[0.06] shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_24px_60px_-24px_rgba(0,0,0,0.7)] backdrop-blur-xl";

const LABEL = "mb-2 block text-sm font-medium text-slate-200";

const INPUT =
  "h-12 w-full rounded-lg border border-white/20 bg-black/30 px-3.5 text-base text-white placeholder:text-slate-400 outline-none transition-colors hover:border-white/35 focus:border-cyan-300 focus:ring-2 focus:ring-cyan-300/25 sm:text-sm";

const SECONDARY_BUTTON = `inline-flex min-h-[44px] items-center justify-center rounded-lg border border-white/25 bg-white/5 px-4 text-sm font-medium text-white transition-colors hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-60 ${FOCUS_RING}`;

const TEXT_BUTTON = `inline-flex min-h-[44px] items-center rounded text-sm font-medium text-cyan-200 underline decoration-cyan-200/40 underline-offset-4 hover:decoration-cyan-200 ${FOCUS_RING}`;

const NOTICE_STYLES: Record<Notice["tone"], string> = {
  success: "border-emerald-400/40 bg-[#0b2a26] text-emerald-100",
  info: "border-cyan-400/40 bg-[#0b2733] text-cyan-100",
  error: "border-rose-400/50 bg-[#33151f] text-rose-100",
};

function parseJson(text: string) {
  try {
    return text ? JSON.parse(text) : null;
  } catch {
    return null;
  }
}

async function fetchDirectory(
  filters: { q?: string; status?: string; angkatan?: string },
  signal?: AbortSignal,
): Promise<Directory> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) if (value) params.set(key, value);
  const res = await fetch(`/api/members/directory?${params.toString()}`, {
    signal,
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Data anggota gagal dimuat (HTTP ${res.status}).`);
  const data = parseJson(await res.text());
  if (!data) throw new Error("Jawaban server tidak bisa dibaca.");
  const members: DirectoryMember[] = Array.isArray(data.members) ? data.members : [];
  return {
    members,
    angkatanList: Array.isArray(data.angkatanList) ? data.angkatanList.map(String) : [],
    counts: data.counts ?? {
      total: members.length,
      aktif: members.filter((m) => m.status !== "Alumni").length,
      alumni: members.filter((m) => m.status === "Alumni").length,
    },
  };
}

function validate(draft: Draft) {
  if (draft.fullName.trim().length < 3) return "Isi nama lengkap, minimal 3 huruf.";
  if (!/^[0-9A-Za-z.\-/]{5,25}$/.test(draft.nim.trim()))
    return "Isi NIM 5-25 karakter tanpa spasi.";
  const year = Number(draft.angkatan);
  const maxYear = new Date().getFullYear() + 1;
  if (!/^\d{4}$/.test(draft.angkatan.trim()) || year < 1960 || year > maxYear)
    return `Isi angkatan 4 angka, antara 1960 dan ${maxYear}.`;
  return null;
}

/** Titik koma dan BOM membuat Excel berbahasa Indonesia membuka kolom dan huruf dengan benar. */
function downloadCsv(members: DirectoryMember[]) {
  const cell = (value: unknown) => {
    let text = String(value ?? "");
    // Cegah isian anggota dijalankan sebagai rumus oleh Excel.
    if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
  };
  const rows = [
    ["Nama lengkap", "NIM", "Angkatan", "Divisi", "Status"],
    ...members.map((m) => [m.fullName, m.nim, m.angkatan, m.divisi, m.status]),
  ];
  const csv = `\ufeff${rows.map((row) => row.map(cell).join(";")).join("\r\n")}`;
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "anggota-hms.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Status({ value }: { value: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-slate-100">
      <span
        aria-hidden="true"
        className={`h-2.5 w-2.5 rounded-full ${
          value === "Alumni" ? "border-2 border-amber-400" : "bg-cyan-300"
        }`}
      />
      {value}
    </span>
  );
}

/** Jumlah anggota per angkatan. Batang yang diklik menjadi penyaring. */
function CohortChart({
  members,
  selected,
  onSelect,
}: {
  members: DirectoryMember[];
  selected: string;
  onSelect: (year: string) => void;
}) {
  const cohorts = useMemo(() => {
    const map = new Map<string, { aktif: number; alumni: number }>();
    for (const member of members) {
      const year = String(member.angkatan || "").trim();
      if (!year) continue;
      const item = map.get(year) ?? { aktif: 0, alumni: 0 };
      item[member.status === "Alumni" ? "alumni" : "aktif"]++;
      map.set(year, item);
    }
    return [...map].sort(([a], [b]) => a.localeCompare(b, "id", { numeric: true }));
  }, [members]);
  if (cohorts.length < 2) return null;
  const max = Math.max(...cohorts.map(([, c]) => c.aktif + c.alumni));

  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 className="text-base font-semibold text-white">Anggota per angkatan</h2>
        <p className="flex gap-4 text-sm text-slate-300">
          <span className="inline-flex items-center gap-2">
            <span aria-hidden="true" className="h-2.5 w-2.5 rounded-sm bg-cyan-300" />{" "}
            Aktif
          </span>
          <span className="inline-flex items-center gap-2">
            <span aria-hidden="true" className="h-2.5 w-2.5 rounded-sm bg-amber-400" />{" "}
            Alumni
          </span>
        </p>
      </div>
      <div className="mt-4 flex gap-1 overflow-x-auto p-1">
        {cohorts.map(([year, count]) => {
          const total = count.aktif + count.alumni;
          const on = selected === year;
          return (
            <button
              key={year}
              type="button"
              aria-pressed={on}
              aria-label={`Angkatan ${year}: ${count.aktif} aktif, ${count.alumni} alumni`}
              onClick={() => onSelect(on ? "" : year)}
              className={`flex min-w-[44px] max-w-[88px] flex-1 flex-col items-center rounded-lg px-1 py-2 text-sm tabular-nums transition-colors ${
                on ? "bg-white/20" : "hover:bg-white/10"
              } ${FOCUS_RING}`}
            >
              <span className="flex h-32 w-full max-w-[36px] flex-col justify-end">
                <span className="mb-1 text-center font-medium text-white">{total}</span>
                <span
                  className={`flex min-h-[4px] flex-col gap-0.5 overflow-hidden rounded-t transition-opacity ${
                    selected && !on ? "opacity-40" : ""
                  }`}
                  style={{ height: `${(total / max) * 100}px` }}
                >
                  {count.alumni > 0 && (
                    <span className="bg-amber-400" style={{ flex: count.alumni }} />
                  )}
                  {count.aktif > 0 && (
                    <span className="bg-cyan-300" style={{ flex: count.aktif }} />
                  )}
                </span>
              </span>
              <span className="mt-2 text-slate-200">{year}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Dialog bawaan browser: fokus terkunci di dalam dan Escape berfungsi. */
function Modal({
  labelledBy,
  onClose,
  className,
  children,
}: {
  labelledBy: string;
  onClose: () => void;
  className: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = previous;
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      onCancel={(e) => {
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        onClose();
      }}
      className={`m-auto w-[calc(100%-2rem)] rounded-2xl border border-white/20 bg-[#0f212c] p-0 text-slate-100 shadow-2xl backdrop:bg-black/75 ${className}`}
    >
      {children}
    </dialog>
  );
}

/** Latar yang sama dengan beranda dan dashboard. */
function Backdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10"
      style={{
        background:
          "radial-gradient(60rem 44rem at 12% 38%, #14657a 0%, transparent 65%), radial-gradient(52rem 40rem at 92% 88%, #24507f 0%, transparent 65%), radial-gradient(40rem 26rem at 78% 0%, #6b5a3f 0%, transparent 60%), #081018",
      }}
    >
      <svg
        className="h-full w-full text-white/[0.13]"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        stroke="currentColor"
      >
        {[180, 300, 420, 540, 660, 780, 900, 1020, 1140].map((radius) => (
          <circle key={radius} cx="1180" cy="60" r={radius} />
        ))}
      </svg>
    </div>
  );
}

export default function AnggotaPage() {
  const { user, isSignedIn } = useUser();
  const isAdmin = Boolean(
    user?.emailAddresses.some(
      (item) =>
        item.emailAddress.trim().toLowerCase() === ADMIN_EMAIL &&
        item.verification?.status === "verified",
    ),
  );

  const [directory, setDirectory] = useState<Directory | null>(null);
  // Data tanpa penyaring, untuk angka ringkasan dan grafik.
  const [overview, setOverview] = useState<Directory | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);

  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<(typeof STATUS_TABS)[number]>("Semua");
  const [angkatan, setAngkatan] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean } | null>(null);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [tick, setTick] = useState(0);

  const [draft, setDraft] = useState<Draft | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Tunggu pengguna berhenti mengetik agar server tidak dipanggil di setiap huruf.
  useEffect(() => {
    const timer = setTimeout(() => setSearch(query.trim()), 300);
    return () => clearTimeout(timer);
  }, [query]);

  const filtering = Boolean(search || angkatan || status !== "Semua");

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError(null);
    fetchDirectory(
      { q: search, status: status === "Semua" ? "" : status, angkatan },
      controller.signal,
    )
      .then((data) => {
        if (controller.signal.aborted) return;
        setDirectory(data);
        setLimit(PAGE_SIZE);
        if (!search && !angkatan && status === "Semua") setOverview(data);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setLoadError(err instanceof Error ? err.message : "Data anggota gagal dimuat.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [search, status, angkatan, tick]);

  useEffect(() => {
    if (!notice || notice.tone === "error") return;
    const timer = setTimeout(() => setNotice(null), 7000);
    return () => clearTimeout(timer);
  }, [notice]);

  const sorted = useMemo(() => {
    const list = [...(directory?.members ?? [])];
    if (sort) {
      list.sort(
        (a, b) =>
          String(a[sort.key] ?? "").localeCompare(String(b[sort.key] ?? ""), "id", {
            numeric: true,
          }) * (sort.desc ? -1 : 1),
      );
    }
    return list;
  }, [directory, sort]);
  const visible = sorted.slice(0, limit);

  // Grafik hanya ditampilkan bila server mengirim seluruh anggota, bukan sebagian.
  const complete = overview && overview.members.length >= overview.counts.total;

  // NIM tidak ditampilkan ke pengunjung. Server juga harus berhenti mengirimnya.
  const columns: { key: SortKey; label: string }[] = [
    { key: "fullName", label: "Nama lengkap" },
    ...(isSignedIn ? [{ key: "nim" as const, label: "NIM" }] : []),
    { key: "angkatan", label: "Angkatan" },
    { key: "divisi", label: "Divisi" },
    { key: "status", label: "Status" },
  ];

  function resetFilters() {
    setQuery("");
    setSearch("");
    setStatus("Semua");
    setAngkatan("");
  }

  function openEditor(member: DirectoryMember) {
    setFormError(null);
    setNotice(null);
    setDraft({
      id: member.id,
      fullName: member.fullName,
      nim: member.nim ?? "",
      angkatan: String(member.angkatan ?? ""),
      divisi: member.divisi ?? "",
      status: member.status === "Alumni" ? "Alumni" : "Aktif",
    });
  }

  const patchDraft = (patch: Partial<Draft>) =>
    setDraft((prev) => (prev ? { ...prev, ...patch } : prev));

  const saveMember = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!draft || !isAdmin || saving) return;
      const problem = validate(draft);
      setFormError(problem);
      if (problem) return;

      setSaving(true);
      try {
        const year = draft.angkatan.trim();
        const division = draft.divisi.trim() || null;
        const res = await fetch(`/api/members/${draft.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fullName: draft.fullName.trim(),
            nim: draft.nim.trim(),
            batchYear: year,
            angkatan: year,
            division,
            divisi: division,
            status: draft.status,
          }),
        });
        if (!res.ok) {
          throw new Error(
            parseJson(await res.text())?.error ??
              `Perubahan belum tersimpan (HTTP ${res.status}). Coba lagi.`,
          );
        }
        setDraft(null);
        setNotice({ tone: "success", text: "Data anggota tersimpan." });
        setTick((n) => n + 1);
        if (filtering) fetchDirectory({}).then(setOverview, () => {});
      } catch (err) {
        setFormError(err instanceof Error ? err.message : "Kesalahan jaringan.");
      } finally {
        setSaving(false);
      }
    },
    [draft, isAdmin, saving, filtering],
  );

  return (
    <div className="relative isolate min-h-screen bg-[#081018] text-slate-100">
      <Backdrop />

      <div className="pointer-events-none fixed inset-x-4 top-4 z-50 flex justify-end sm:left-auto sm:right-6 sm:top-20 sm:w-96">
        {notice && (
          <div
            role={notice.tone === "error" ? "alert" : "status"}
            className={`pointer-events-auto flex w-full items-center gap-3 rounded-xl border py-2 pl-4 pr-2 text-sm shadow-2xl shadow-black/60 ${NOTICE_STYLES[notice.tone]}`}
          >
            <p className="min-w-0 flex-1 break-words">{notice.text}</p>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className={`min-h-[44px] rounded-lg px-3 font-medium hover:bg-white/10 ${FOCUS_RING}`}
            >
              Tutup
            </button>
          </div>
        )}
      </div>

      <header className="z-20 border-b border-white/15 bg-black/20 backdrop-blur-xl md:sticky md:top-0">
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
            {NAV_LINKS.map((item) => {
              const current = item.href === "/anggota";
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={current ? "page" : undefined}
                  className={`flex min-h-[44px] items-center rounded-lg px-3 text-sm transition-colors hover:bg-white/10 hover:text-white ${
                    current ? "font-semibold text-white" : "text-slate-200"
                  } ${FOCUS_RING}`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="ml-auto flex items-center gap-3">
            <Link href="/dashboard" className={SECONDARY_BUTTON}>
              {isSignedIn ? "Dashboard" : "Portal Anggota"}
            </Link>
            {isSignedIn && <UserButton />}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6 sm:pb-28 sm:pt-14">
        <h1 className="text-balance text-4xl font-semibold leading-tight tracking-tight text-white sm:text-5xl">
          Anggota dan alumni
        </h1>
        <p className="mt-3 max-w-prose text-base leading-relaxed text-slate-200">
          Direktori anggota aktif dan alumni Teknik Sipil UNTAG Samarinda.
        </p>

        {overview && (
          <section
            aria-label="Ringkasan"
            className={`mt-10 grid gap-x-12 gap-y-8 p-5 sm:p-6 ${PANEL} ${
              complete ? "lg:grid-cols-[auto_minmax(0,1fr)]" : ""
            }`}
          >
            <dl className={`flex gap-x-10 gap-y-5 ${complete ? "lg:flex-col" : ""}`}>
              {[
                { label: "Terdata", value: overview.counts.total },
                { label: "Aktif", value: overview.counts.aktif },
                { label: "Alumni", value: overview.counts.alumni },
              ].map((item) => (
                <div key={item.label}>
                  <dt className="text-sm text-slate-300">{item.label}</dt>
                  <dd className="text-3xl font-semibold tabular-nums tracking-tight text-white">
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>
            {complete && (
              <CohortChart
                members={overview.members}
                selected={angkatan}
                onSelect={setAngkatan}
              />
            )}
          </section>
        )}

        <section
          aria-label="Penyaring"
          className="mt-8 grid gap-4 lg:grid-cols-[minmax(0,1fr)_200px_auto]"
        >
          <input
            type="search"
            aria-label="Cari anggota"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama, angkatan, atau divisi"
            className={INPUT}
          />
          <select
            aria-label="Saring menurut angkatan"
            value={angkatan}
            onChange={(e) => setAngkatan(e.target.value)}
            className={`${INPUT} [&>option]:bg-[#0f212c]`}
          >
            <option value="">Semua angkatan</option>
            {[
              ...new Set([
                ...((overview ?? directory)?.angkatanList ?? []),
                ...(angkatan ? [angkatan] : []),
              ]),
            ].map((year) => (
              <option key={year} value={year}>
                Angkatan {year}
              </option>
            ))}
          </select>
          <div role="group" aria-label="Saring menurut status" className="flex gap-2">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                aria-pressed={status === tab}
                onClick={() => setStatus(tab)}
                className={`min-h-[48px] rounded-lg border px-4 text-sm font-medium transition-colors ${
                  status === tab
                    ? "border-white bg-white text-slate-950"
                    : "border-white/20 text-slate-200 hover:bg-white/10 hover:text-white"
                } ${FOCUS_RING}`}
              >
                {tab}
              </button>
            ))}
          </div>
        </section>

        {loadError ? (
          <div role="alert" className={`mt-8 max-w-xl p-6 ${PANEL}`}>
            <h2 className="text-lg font-semibold text-white">
              Data anggota belum bisa ditampilkan
            </h2>
            <p className="mt-2 text-sm text-slate-300">{loadError}</p>
            <button
              type="button"
              onClick={() => setTick((n) => n + 1)}
              className={`mt-5 ${SECONDARY_BUTTON}`}
            >
              Muat ulang
            </button>
          </div>
        ) : !directory ? (
          <div role="status" className="mt-8">
            <span className="sr-only">Memuat data anggota...</span>
            <div className="h-96 rounded-2xl bg-white/5 motion-safe:animate-pulse" />
          </div>
        ) : (
          <>
            <div className="mt-6 flex min-h-[44px] flex-wrap items-center gap-x-6">
              <p role="status" className="text-sm text-slate-300">
                {loading ? "Memuat..." : `${sorted.length} orang ditemukan`}
              </p>
              {filtering && (
                <button type="button" onClick={resetFilters} className={TEXT_BUTTON}>
                  Hapus penyaring
                </button>
              )}
              {isAdmin && sorted.length > 0 && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => downloadCsv(sorted)}
                  className={`ml-auto ${TEXT_BUTTON}`}
                >
                  Unduh CSV
                </button>
              )}
            </div>

            {sorted.length === 0 ? (
              <p className={`mt-2 p-6 text-base text-slate-200 ${PANEL}`}>
                {filtering
                  ? "Tidak ada anggota yang cocok."
                  : "Belum ada anggota yang terdata."}
              </p>
            ) : (
              <div className={`mt-2 transition-opacity ${loading ? "opacity-60" : ""}`}>
                {/* Ponsel: daftar. Layar lebar: tabel. */}
                <ul className="border-t border-white/20 md:hidden">
                  {visible.map((member) => (
                    <li
                      key={member.id}
                      className="flex items-center justify-between gap-4 border-b border-white/20 py-4"
                    >
                      <div className="min-w-0">
                        <p className="break-words text-base font-semibold text-white">
                          {member.fullName}
                        </p>
                        <p className="mt-1 text-sm text-slate-300">
                          Angkatan {member.angkatan || "-"},{" "}
                          {member.divisi || "Anggota biasa"}
                        </p>
                        {isSignedIn && member.nim && (
                          <p className="mt-0.5 text-sm tabular-nums text-slate-300">
                            NIM {member.nim}
                          </p>
                        )}
                      </div>
                      <div className="flex shrink-0 flex-col items-end text-sm">
                        <Status value={member.status} />
                        {isAdmin && (
                          <button
                            type="button"
                            aria-label={`Ubah data ${member.fullName}`}
                            onClick={() => openEditor(member)}
                            className={TEXT_BUTTON}
                          >
                            Ubah
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>

                <div className={`hidden overflow-x-auto md:block ${PANEL}`}>
                  <table className="w-full text-left text-base">
                    <thead className="border-b border-white/20 text-sm">
                      <tr>
                        {columns.map((column) => {
                          const on = sort?.key === column.key;
                          return (
                            <th
                              key={column.key}
                              scope="col"
                              aria-sort={
                                on ? (sort.desc ? "descending" : "ascending") : undefined
                              }
                              className="px-3 py-1 font-medium first:pl-5"
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  setSort({
                                    key: column.key,
                                    desc: on ? !sort.desc : false,
                                  })
                                }
                                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded hover:text-white ${
                                  on ? "text-white" : "text-slate-300"
                                } ${FOCUS_RING}`}
                              >
                                {column.label}
                                <svg
                                  aria-hidden="true"
                                  width="10"
                                  height="6"
                                  viewBox="0 0 10 6"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="1.75"
                                  className={`${on ? "" : "opacity-0"} ${on && !sort.desc ? "rotate-180" : ""}`}
                                >
                                  <path d="M1 1l4 4 4-4" />
                                </svg>
                              </button>
                            </th>
                          );
                        })}
                        {isAdmin && (
                          <th scope="col" className="px-5">
                            <span className="sr-only">Tindakan</span>
                          </th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10">
                      {visible.map((member) => (
                        <tr
                          key={member.id}
                          className="transition-colors hover:bg-white/[0.06]"
                        >
                          <th
                            scope="row"
                            className="py-3.5 pl-5 pr-3 font-semibold text-white"
                          >
                            {member.fullName}
                          </th>
                          {isSignedIn && (
                            <td className="px-3 py-3.5 tabular-nums text-slate-200">
                              {member.nim || "-"}
                            </td>
                          )}
                          <td className="px-3 py-3.5 tabular-nums text-slate-200">
                            {member.angkatan || "-"}
                          </td>
                          <td className="px-3 py-3.5 text-slate-200">
                            {member.divisi || "Anggota biasa"}
                          </td>
                          <td className="px-3 py-3.5">
                            <Status value={member.status} />
                          </td>
                          {isAdmin && (
                            <td className="px-5 text-right">
                              <button
                                type="button"
                                aria-label={`Ubah data ${member.fullName}`}
                                onClick={() => openEditor(member)}
                                className={TEXT_BUTTON}
                              >
                                Ubah
                              </button>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {sorted.length > limit && (
                  <button
                    type="button"
                    onClick={() => setLimit((n) => n + PAGE_SIZE)}
                    className={`mt-6 ${SECONDARY_BUTTON}`}
                  >
                    Tampilkan {Math.min(PAGE_SIZE, sorted.length - limit)} orang lagi
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </main>

      <footer className="border-t border-white/15 bg-black/20">
        <div className="mx-auto max-w-6xl px-4 py-8 text-sm text-slate-300 sm:px-6">
          <p className="font-semibold text-white">Himpunan Mahasiswa Sipil</p>
          <p className="mt-1">Universitas 17 Agustus 1945 Samarinda</p>
        </div>
      </footer>

      {isAdmin && draft && (
        <Modal
          labelledBy="ubah-judul"
          onClose={() => {
            if (!saving) setDraft(null);
          }}
          className="max-w-lg"
        >
          <form onSubmit={saveMember} noValidate className="space-y-5 p-5 sm:p-6">
            <h2 id="ubah-judul" className="text-xl font-semibold text-white">
              Ubah data anggota
            </h2>
            <div>
              <label htmlFor="draft-name" className={LABEL}>
                Nama lengkap
              </label>
              <input
                id="draft-name"
                autoComplete="off"
                value={draft.fullName}
                onChange={(e) => patchDraft({ fullName: e.target.value })}
                className={INPUT}
              />
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="draft-nim" className={LABEL}>
                  NIM
                </label>
                <input
                  id="draft-nim"
                  autoComplete="off"
                  value={draft.nim}
                  onChange={(e) => patchDraft({ nim: e.target.value })}
                  className={`${INPUT} tabular-nums`}
                />
              </div>
              <div>
                <label htmlFor="draft-year" className={LABEL}>
                  Angkatan
                </label>
                <input
                  id="draft-year"
                  inputMode="numeric"
                  maxLength={4}
                  autoComplete="off"
                  value={draft.angkatan}
                  onChange={(e) => patchDraft({ angkatan: e.target.value })}
                  className={`${INPUT} tabular-nums`}
                />
              </div>
              <div>
                <label htmlFor="draft-division" className={LABEL}>
                  Divisi (opsional)
                </label>
                <input
                  id="draft-division"
                  autoComplete="off"
                  value={draft.divisi}
                  onChange={(e) => patchDraft({ divisi: e.target.value })}
                  className={INPUT}
                />
              </div>
              <div>
                <label htmlFor="draft-status" className={LABEL}>
                  Status
                </label>
                <select
                  id="draft-status"
                  value={draft.status}
                  onChange={(e) =>
                    patchDraft({
                      status: e.target.value === "Alumni" ? "Alumni" : "Aktif",
                    })
                  }
                  className={`${INPUT} [&>option]:bg-[#0f212c]`}
                >
                  <option>Aktif</option>
                  <option>Alumni</option>
                </select>
              </div>
            </div>
            {formError && (
              <p
                role="alert"
                className={`rounded-lg border px-4 py-3 text-sm ${NOTICE_STYLES.error}`}
              >
                {formError}
              </p>
            )}
            <div className="flex justify-end gap-3 border-t border-white/15 pt-5">
              <button
                type="button"
                disabled={saving}
                onClick={() => setDraft(null)}
                className={SECONDARY_BUTTON}
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className={`min-h-[44px] rounded-lg bg-white px-6 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-50 disabled:cursor-not-allowed disabled:opacity-60 ${FOCUS_RING}`}
              >
                {saving ? "Menyimpan..." : "Simpan"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
