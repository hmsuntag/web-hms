"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth, UserButton, useUser } from "@clerk/nextjs";

type Officer = {
  id: string;
  role: string;
  name: string;
  photoUrl?: string;
};

type DivisionItem = {
  id: string;
  name: string;
  focus: string;
  officers: Officer[];
};

type StructurePayload = {
  coreLeadership: Officer[];
  divisions: DivisionItem[];
};

const ADMIN_EMAIL = "hmsuntag@gmail.com";

const INITIAL_CORE_LEADERSHIP: Officer[] = [
  { id: "core-ketua", role: "Ketua Umum", name: "Nama Ketua Umum" },
  { id: "core-wakil", role: "Wakil Ketua Umum", name: "Nama Wakil Ketua Umum" },
  { id: "core-sekretaris", role: "Sekretaris Umum", name: "Nama Sekretaris Umum" },
  { id: "core-bendahara", role: "Bendahara Umum", name: "Nama Bendahara Umum" },
];

const INITIAL_DIVISIONS: DivisionItem[] = [
  {
    id: "bph",
    name: "Badan Pengurus Harian (BPH)",
    focus: "Koordinasi umum, kesekretariatan, keuangan, dan arah gerak himpunan.",
    officers: [
      { id: "bph-1", role: "Ketua Umum", name: "Nama Ketua Umum" },
      { id: "bph-2", role: "Wakil Ketua Umum", name: "Nama Wakil Ketua Umum" },
      { id: "bph-3", role: "Sekretaris", name: "Nama Sekretaris" },
      { id: "bph-4", role: "Bendahara", name: "Nama Bendahara" },
    ],
  },
  {
    id: "psdm",
    name: "PSDM",
    focus: "Kaderisasi, database anggota, pengembangan soft skill, dan pendampingan mahasiswa.",
    officers: [
      { id: "psdm-1", role: "Koordinator Bidang", name: "Nama Koordinator PSDM" },
      { id: "psdm-2", role: "Anggota Bidang", name: "Anggota PSDM 1" },
      { id: "psdm-3", role: "Anggota Bidang", name: "Anggota PSDM 2" },
    ],
  },
  {
    id: "minat-bakat",
    name: "Minat & Bakat",
    focus: "Olahraga, seni, e-sports, dan penguatan solidaritas lintas angkatan.",
    officers: [
      { id: "mb-1", role: "Koordinator Bidang", name: "Nama Koordinator Minat & Bakat" },
      { id: "mb-2", role: "Anggota Bidang", name: "Anggota Minat & Bakat 1" },
      { id: "mb-3", role: "Anggota Bidang", name: "Anggota Minat & Bakat 2" },
    ],
  },
  {
    id: "akademik-riset",
    name: "Akademik & Riset",
    focus: "Studi kasus teknik sipil, asistensi software/survei, dan kompetisi ilmiah.",
    officers: [
      { id: "ar-1", role: "Koordinator Bidang", name: "Nama Koordinator Akademik & Riset" },
      { id: "ar-2", role: "Anggota Bidang", name: "Anggota Akademik & Riset 1" },
      { id: "ar-3", role: "Anggota Bidang", name: "Anggota Akademik & Riset 2" },
    ],
  },
  {
    id: "humas-media",
    name: "Humas & Media",
    focus: "Publikasi berita, kemitraan eksternal, dokumentasi, dan kanal informasi resmi.",
    officers: [
      { id: "hm-1", role: "Koordinator Bidang", name: "Nama Koordinator Humas & Media" },
      { id: "hm-2", role: "Anggota Bidang", name: "Anggota Humas & Media 1" },
      { id: "hm-3", role: "Anggota Bidang", name: "Anggota Humas & Media 2" },
    ],
  },
];

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "HMS";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function OfficerAvatar({ officer, size = "md" }: { officer: Officer; size?: "sm" | "md" }) {
  const dims = size === "md" ? "h-14 w-14 text-sm" : "h-11 w-11 text-xs";

  if (officer.photoUrl) {
    return (
      <img
        src={officer.photoUrl}
        alt={`${officer.role} - ${officer.name}`}
        className={`${dims} shrink-0 rounded-2xl border border-cyan-400/35 object-cover ring-2 ring-cyan-500/20`}
      />
    );
  }

  return (
    <div
      aria-label={`${officer.role} - ${officer.name}`}
      className={`${dims} flex shrink-0 items-center justify-center rounded-2xl border border-cyan-400/30 bg-gradient-to-br from-cyan-500/15 via-indigo-500/15 to-slate-900 font-semibold tracking-wider text-cyan-200`}
    >
      {getInitials(officer.name)}
    </div>
  );
}

type EditTarget =
  | { scope: "core"; officer: Officer }
  | { scope: "division"; divisionId: string; divisionName: string; divisionFocus: string; officer: Officer };

export default function StrukturPage() {
  const { isSignedIn } = useAuth();
  const { user } = useUser();

  const userEmails = [
    user?.primaryEmailAddress?.emailAddress,
    ...(user?.emailAddresses?.map((e) => e.emailAddress) ?? []),
  ]
    .filter((v): v is string => Boolean(v))
    .map((v) => v.trim().toLowerCase());
  const isAdmin = Boolean(isSignedIn && userEmails.includes(ADMIN_EMAIL));

  const [coreLeadership, setCoreLeadership] = useState<Officer[]>(INITIAL_CORE_LEADERSHIP);
  const [divisions, setDivisions] = useState<DivisionItem[]>(INITIAL_DIVISIONS);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [editTarget, setEditTarget] = useState<EditTarget | null>(null);
  const [roleInput, setRoleInput] = useState("");
  const [nameInput, setNameInput] = useState("");
  const [photoUrlInput, setPhotoUrlInput] = useState("");
  const [focusInput, setFocusInput] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/structure", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) return null;
        const raw = await res.text();
        if (!raw) return null;
        try {
          return JSON.parse(raw) as Partial<StructurePayload>;
        } catch {
          return null;
        }
      })
      .then((data) => {
        if (!active || !data) return;
        if (Array.isArray(data.coreLeadership) && data.coreLeadership.length > 0) {
          setCoreLeadership(data.coreLeadership);
        }
        if (Array.isArray(data.divisions) && data.divisions.length > 0) {
          setDivisions(data.divisions);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  function openCoreEdit(officer: Officer) {
    if (!isAdmin) return;
    setFeedback(null);
    setEditTarget({ scope: "core", officer });
    setRoleInput(officer.role);
    setNameInput(officer.name);
    setPhotoUrlInput(officer.photoUrl ?? "");
    setFocusInput("");
  }

  function openDivisionEdit(div: DivisionItem, officer: Officer) {
    if (!isAdmin) return;
    setFeedback(null);
    setEditTarget({
      scope: "division",
      divisionId: div.id,
      divisionName: div.name,
      divisionFocus: div.focus,
      officer,
    });
    setRoleInput(officer.role);
    setNameInput(officer.name);
    setPhotoUrlInput(officer.photoUrl ?? "");
    setFocusInput(div.focus);
  }

  async function handlePhotoUpload(file: File) {
    if (!isAdmin) return;
    setUploading(true);
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "structure");

      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const raw = await res.text();
      const data = raw ? JSON.parse(raw) : {};
      if (!res.ok || !data.url) {
        setFeedback(data.error ?? `Gagal upload foto (HTTP ${res.status}).`);
      } else {
        setPhotoUrlInput(data.url);
        setFeedback("Foto pengurus terunggah ke R2. Klik Simpan Perubahan.");
      }
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Kesalahan upload foto.");
    } finally {
      setUploading(false);
    }
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!isAdmin || !editTarget) return;

    setSaving(true);
    setFeedback(null);

    const updatedOfficer: Officer = {
      id: editTarget.officer.id,
      role: roleInput.trim() || editTarget.officer.role,
      name: nameInput.trim() || editTarget.officer.name,
      photoUrl: photoUrlInput.trim() || undefined,
    };

    const nextCore =
      editTarget.scope === "core"
        ? coreLeadership.map((item) =>
            item.id === editTarget.officer.id ? updatedOfficer : item
          )
        : coreLeadership;

    const nextDivisions =
      editTarget.scope === "division"
        ? divisions.map((div) =>
            div.id === editTarget.divisionId
              ? {
                  ...div,
                  focus: focusInput.trim() || div.focus,
                  officers: div.officers.map((item) =>
                    item.id === editTarget.officer.id ? updatedOfficer : item
                  ),
                }
              : div
          )
        : divisions;

    setCoreLeadership(nextCore);
    setDivisions(nextDivisions);

    try {
      const res = await fetch("/api/structure", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          coreLeadership: nextCore,
          divisions: nextDivisions,
        }),
      });

      if (!res.ok) {
        const raw = await res.text();
        let data: { error?: string } = {};
        if (raw) {
          try {
            data = JSON.parse(raw);
          } catch {
            data = { error: raw };
          }
        }
        setFeedback(
          data.error ??
            "Perubahan tampil di sesi ini, namun endpoint /api/structure belum tersedia di server."
        );
      } else {
        setFeedback("Struktur pengurus berhasil disimpan.");
      }
      setEditTarget(null);
    } catch (err) {
      setFeedback(
        err instanceof Error
          ? `Perubahan lokal diterapkan (${err.message}).`
          : "Perubahan lokal diterapkan."
      );
      setEditTarget(null);
    } finally {
      setSaving(false);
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
                Struktur Organisasi HMS
              </h1>
              <p className="text-xs text-slate-400 sm:text-sm">
                Direktori bidang, posisi pengurus, dan fungsi kepengurusan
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

        {feedback && (
          <div className="rounded-2xl border border-cyan-400/30 bg-cyan-500/10 px-4 py-3 text-xs text-cyan-100 backdrop-blur-md">
            {feedback}
          </div>
        )}

        {/* Pimpinan Inti */}
        <section
          className="hms-fade-up space-y-3"
          style={{ animationDelay: "90ms" }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">
              Pimpinan Inti Himpunan
            </h2>
            <span className="text-xs text-slate-400">
              {isAdmin ? `Mode Admin · ${ADMIN_EMAIL}` : "Periode Kepengurusan"}
            </span>
          </div>
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {coreLeadership.map((leader) => (
              <article
                key={leader.id}
                className="group relative flex flex-col justify-between gap-3 overflow-hidden rounded-3xl border border-white/10 bg-slate-900/65 p-4 shadow-xl shadow-black/30 backdrop-blur-xl transition duration-300 hover:-translate-y-0.5 hover:border-cyan-400/35"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/0 to-transparent transition duration-300 group-hover:via-cyan-400/60"
                />
                <div className="flex items-center gap-3.5">
                  <OfficerAvatar officer={leader} size="md" />
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-cyan-300">
                      {leader.role}
                    </p>
                    <p className="truncate text-sm font-semibold text-white">
                      {leader.name}
                    </p>
                  </div>
                </div>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => openCoreEdit(leader)}
                    className="w-full rounded-xl border border-cyan-400/30 bg-cyan-500/10 px-3 py-1.5 text-[11px] font-semibold text-cyan-100 transition hover:bg-cyan-500/20"
                  >
                    Edit Posisi
                  </button>
                )}
              </article>
            ))}
          </div>
        </section>

        {/* Bidang & Anggota */}
        <section
          className="hms-fade-up grid gap-4 md:grid-cols-2"
          style={{ animationDelay: "160ms" }}
        >
          {divisions.map((div, idx) => (
            <section
              key={div.id}
              style={{ animationDelay: `${180 + idx * 70}ms` }}
              className="hms-fade-up group relative flex flex-col justify-between space-y-4 overflow-hidden rounded-3xl border border-white/10 bg-slate-900/60 p-5 shadow-2xl shadow-black/30 backdrop-blur-xl transition duration-300 hover:-translate-y-0.5 hover:border-cyan-400/35"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/0 to-transparent transition duration-300 group-hover:via-cyan-400/60"
              />
              <div className="space-y-1.5">
                <h2 className="text-base font-semibold text-cyan-200">{div.name}</h2>
                <p className="text-sm leading-relaxed text-slate-300">{div.focus}</p>
              </div>

              <div className="grid gap-2.5 border-t border-white/10 pt-3.5 sm:grid-cols-2">
                {div.officers.map((officer) => (
                  <div
                    key={officer.id}
                    className="flex flex-col justify-between gap-2 rounded-2xl border border-white/10 bg-slate-950/65 p-2.5 transition hover:border-cyan-400/25"
                  >
                    <div className="flex items-center gap-3">
                      <OfficerAvatar officer={officer} size="sm" />
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                          {officer.role}
                        </p>
                        <p className="truncate text-xs font-medium text-white">
                          {officer.name}
                        </p>
                      </div>
                    </div>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => openDivisionEdit(div, officer)}
                        className="rounded-lg border border-cyan-400/25 bg-cyan-500/10 px-2.5 py-1 text-[10px] font-semibold text-cyan-100 transition hover:bg-cyan-500/20"
                      >
                        Edit Pengurus
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </section>
          ))}
        </section>
      </div>

      {isAdmin && editTarget && (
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
                <h2 className="text-lg font-bold text-white">
                  {editTarget.scope === "core"
                    ? "Edit Pimpinan Inti"
                    : `Edit ${editTarget.divisionName}`}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-300 transition hover:bg-white/15 hover:text-white"
              >
                Tutup
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.15em] text-slate-400">
                  Jabatan / Posisi
                </label>
                <input
                  required
                  value={roleInput}
                  onChange={(e) => setRoleInput(e.target.value)}
                  className="w-full rounded-2xl border border-white/10 bg-slate-950/80 px-4 py-2.5 text-sm text-white outline-none transition focus:border-cyan-400/70 focus:ring-4 focus:ring-cyan-500/15"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.15em] text-slate-400">
                  Nama Pengurus
                </label>
                <input
                  required
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="w-full rounded-2xl border border-white/10 bg-slate-950/80 px-4 py-2.5 text-sm text-white outline-none transition focus:border-cyan-400/70 focus:ring-4 focus:ring-cyan-500/15"
                />
              </div>

              {editTarget.scope === "division" && (
                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.15em] text-slate-400">
                    Fokus Bidang
                  </label>
                  <textarea
                    rows={2}
                    value={focusInput}
                    onChange={(e) => setFocusInput(e.target.value)}
                    className="w-full rounded-2xl border border-white/10 bg-slate-950/80 px-4 py-2.5 text-sm text-white outline-none transition focus:border-cyan-400/70 focus:ring-4 focus:ring-cyan-500/15"
                  />
                </div>
              )}

              <div className="space-y-2 rounded-2xl border border-white/10 bg-slate-950/65 p-3.5">
                <label className="block text-[11px] font-semibold uppercase tracking-[0.15em] text-slate-400">
                  Foto Pengurus (Upload R2 atau URL)
                </label>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={uploading}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handlePhotoUpload(file);
                    e.target.value = "";
                  }}
                  className="text-xs text-slate-300 file:mr-3 file:cursor-pointer file:rounded-xl file:border file:border-cyan-400/30 file:bg-cyan-500/15 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-cyan-100"
                />
                <input
                  value={photoUrlInput}
                  onChange={(e) => setPhotoUrlInput(e.target.value)}
                  placeholder="https://... (opsional)"
                  className="w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-xs text-white placeholder:text-slate-600 outline-none focus:border-cyan-400/70"
                />
                {uploading && (
                  <p className="text-xs text-cyan-300">Mengunggah foto...</p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEditTarget(null)}
                  className="rounded-2xl border border-white/10 bg-white/5 px-4 py-2.5 text-xs font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="rounded-2xl bg-gradient-to-r from-cyan-500 via-sky-500 to-indigo-500 px-5 py-2.5 text-xs font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-110 disabled:opacity-50"
                >
                  {saving ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}