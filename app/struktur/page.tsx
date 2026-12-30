"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { UserButton, useUser } from "@clerk/nextjs";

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

type Notice = { tone: "success" | "info" | "error"; text: string };

type Draft = {
  kind: "core" | "officer" | "division";
  divisionId?: string;
  officerId?: string; // Kosong berarti pengurus baru.
  role: string;
  name: string;
  photoUrl: string;
  focus: string;
};

// Hanya mengatur tombol yang terlihat. Izin sebenarnya wajib diperiksa di server.
const ADMIN_EMAIL = "hmsuntag@gmail.com";

// Isi periode resmi, misalnya "Periode 2026/2027". Bila kosong, tidak ditampilkan.
const PERIOD = "";

const MAX_PHOTO_MB = 4;
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

const NAV_LINKS = [
  { href: "/anggota", label: "Anggota" },
  { href: "/berita", label: "Berita" },
  { href: "/struktur", label: "Struktur" },
];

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
    focus:
      "Kaderisasi, database anggota, pengembangan soft skill, dan pendampingan mahasiswa.",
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
      {
        id: "ar-1",
        role: "Koordinator Bidang",
        name: "Nama Koordinator Akademik & Riset",
      },
      { id: "ar-2", role: "Anggota Bidang", name: "Anggota Akademik & Riset 1" },
      { id: "ar-3", role: "Anggota Bidang", name: "Anggota Akademik & Riset 2" },
    ],
  },
  {
    id: "humas-media",
    name: "Humas & Media",
    focus:
      "Publikasi berita, kemitraan eksternal, dokumentasi, dan kanal informasi resmi.",
    officers: [
      { id: "hm-1", role: "Koordinator Bidang", name: "Nama Koordinator Humas & Media" },
      { id: "hm-2", role: "Anggota Bidang", name: "Anggota Humas & Media 1" },
      { id: "hm-3", role: "Anggota Bidang", name: "Anggota Humas & Media 2" },
    ],
  },
];

const INITIAL_DATA: StructurePayload = {
  coreLeadership: INITIAL_CORE_LEADERSHIP,
  divisions: INITIAL_DIVISIONS,
};

// Nama contoh di atas tidak boleh tampil ke publik seolah nama orang.
const PLACEHOLDER_NAMES = new Set(
  [...INITIAL_CORE_LEADERSHIP, ...INITIAL_DIVISIONS.flatMap((d) => d.officers)].map(
    (o) => o.name,
  ),
);
const isFilled = (officer: Officer) =>
  Boolean(officer.name.trim()) && !PLACEHOLDER_NAMES.has(officer.name);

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

/** 404 atau data kosong berarti struktur belum pernah disimpan. Kegagalan lain dilempar. */
async function fetchStructure(): Promise<StructurePayload> {
  const res = await fetch("/api/structure", { cache: "no-store" });
  if (res.status === 404) return INITIAL_DATA;
  if (!res.ok) throw new Error(`Struktur gagal dimuat (HTTP ${res.status}).`);
  const text = await res.text();
  const data = parseJson(text) as Partial<StructurePayload> | null;
  if (text && !data) throw new Error("Jawaban server tidak bisa dibaca.");
  return {
    coreLeadership: data?.coreLeadership?.length
      ? data.coreLeadership
      : INITIAL_CORE_LEADERSHIP,
    divisions: data?.divisions?.length ? data.divisions : INITIAL_DIVISIONS,
  };
}

function applyDraft(
  data: StructurePayload,
  draft: Draft,
  remove = false,
): StructurePayload {
  if (draft.kind === "core") {
    return {
      ...data,
      coreLeadership: data.coreLeadership.map((item) =>
        item.id === draft.officerId ? toOfficer(draft, item.id) : item,
      ),
    };
  }
  if (!data.divisions.some((div) => div.id === draft.divisionId)) {
    throw new Error("Bidang ini sudah tidak ada. Muat ulang halaman.");
  }
  return {
    ...data,
    divisions: data.divisions.map((div) => {
      if (div.id !== draft.divisionId) return div;
      if (draft.kind === "division") {
        return { ...div, name: draft.name.trim(), focus: draft.focus.trim() };
      }
      if (remove) {
        return {
          ...div,
          officers: div.officers.filter((item) => item.id !== draft.officerId),
        };
      }
      if (!draft.officerId) {
        return {
          ...div,
          officers: [...div.officers, toOfficer(draft, `${div.id}-${Date.now()}`)],
        };
      }
      return {
        ...div,
        officers: div.officers.map((item) =>
          item.id === draft.officerId ? toOfficer(draft, item.id) : item,
        ),
      };
    }),
  };
}

function toOfficer(draft: Draft, id: string): Officer {
  return {
    id,
    role: draft.role.trim(),
    name: draft.name.trim(),
    photoUrl: draft.photoUrl.trim() || undefined,
  };
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length < 2) return (parts[0] ?? "").slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function Avatar({ officer, className }: { officer: Officer; className: string }) {
  if (officer.photoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={officer.photoUrl}
        alt=""
        loading="lazy"
        className={`shrink-0 rounded-xl bg-black/30 object-cover ${className}`}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-xl border font-semibold ${
        isFilled(officer)
          ? "border-white/15 bg-black/25 text-white/85"
          : "border-dashed border-white/30 text-slate-300"
      } ${className}`}
    >
      {isFilled(officer) ? getInitials(officer.name) : "?"}
    </span>
  );
}

function OfficerName({ officer, className }: { officer: Officer; className: string }) {
  return isFilled(officer) ? (
    <p className={`break-words font-semibold text-white ${className}`}>{officer.name}</p>
  ) : (
    <p className={`text-slate-300 ${className}`}>Belum diisi</p>
  );
}

/** Titik buhul, sama seperti pada jembatan di beranda. */
function Joint({ className }: { className: string }) {
  return (
    <span
      aria-hidden="true"
      className={`absolute h-3 w-3 rounded-full border-2 border-slate-200 bg-[#081018] ${className}`}
    />
  );
}

const METALS = {
  gold: "#8f7443 0%, #f7e7bd 22%, #b8965a 45%, #fff6dc 62%, #9c7d48 82%, #ecd6a2 100%",
  silver: "#5f7180 0%, #e6eef4 24%, #8496a4 48%, #ffffff 64%, #6b7e8d 84%, #cbd8e1 100%",
};

// Menyisakan garis tepi 1,5px saja dari sebuah bidang berwarna.
const RING_MASK: React.CSSProperties = {
  padding: "1.5px",
  WebkitMask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
  WebkitMaskComposite: "xor",
  mask: "linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)",
};

// Efek gerak hanya untuk mouse, dan mati bila pengguna memilih "kurangi gerakan".
function canAnimate(e: React.PointerEvent) {
  return (
    e.pointerType === "mouse" &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** Kartu kaca bertepi logam yang miring mengikuti kursor. Isinya melayang di atas kaca. */
function TiltCard({
  metal,
  maxTilt,
  className = "",
  children,
}: {
  metal: keyof typeof METALS;
  maxTilt: number;
  className?: string;
  children: React.ReactNode;
}) {
  const cardRef = useRef<HTMLDivElement>(null);

  function setTilt(x: number, y: number, lift: number) {
    const style = cardRef.current?.style;
    if (!style) return;
    style.setProperty("--rx", `${(0.5 - y) * 2 * maxTilt}deg`);
    style.setProperty("--ry", `${(x - 0.5) * 2 * maxTilt}deg`);
    style.setProperty("--gx", `${x * 100}%`);
    style.setProperty("--gy", `${y * 100}%`);
    style.setProperty("--angle", `${115 + (x - 0.5) * 120}deg`);
    style.setProperty("--lift", String(lift));
  }

  return (
    <div
      onPointerMove={(e) => {
        if (!canAnimate(e)) return;
        const box = e.currentTarget.getBoundingClientRect();
        const limit = (n: number) => Math.max(0, Math.min(1, n));
        setTilt(
          limit((e.clientX - box.left) / box.width),
          limit((e.clientY - box.top) / box.height),
          1,
        );
      }}
      onPointerLeave={() => setTilt(0.5, 0.5, 0)}
      className={className}
      style={{ perspective: "900px" }}
    >
      <div
        ref={cardRef}
        className="relative h-full rounded-2xl transition-transform duration-200 ease-out"
        style={{
          transform: "rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg))",
          transformStyle: "preserve-3d",
        }}
      >
        {/* Bayangan bergeser berlawanan arah dengan kemiringan */}
        <span
          aria-hidden="true"
          className="absolute inset-x-6 bottom-0 top-10 rounded-2xl bg-black/70 blur-2xl transition-transform duration-200 ease-out"
          style={{
            transform: "translate3d(calc(var(--ry, 0deg) / 1deg * -1.5px), 22px, -1px)",
          }}
        />
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-2xl backdrop-blur-xl"
          style={{
            background:
              metal === "gold"
                ? "linear-gradient(135deg, rgba(247,231,189,0.17), rgba(16,32,42,0.72) 42%, rgba(16,32,42,0.6))"
                : "linear-gradient(135deg, rgba(230,238,244,0.15), rgba(16,32,42,0.66) 45%, rgba(16,32,42,0.5))",
          }}
        />
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-2xl"
          style={{
            background: `linear-gradient(var(--angle, 115deg), ${METALS[metal]})`,
            ...RING_MASK,
          }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-2xl transition-opacity duration-300"
          style={{
            opacity: "var(--lift, 0)",
            background:
              "radial-gradient(circle at var(--gx, 50%) var(--gy, 50%), rgba(255,255,255,0.2), transparent 55%)",
          }}
        />
        <div
          className="relative h-full transition-transform duration-200 ease-out"
          style={{ transform: "translateZ(calc(var(--lift, 0) * 28px))" }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

/** Panel lebar tidak dimiringkan agar tetap nyaman dibaca; hanya tepinya yang menyala. */
function GlowPanel({ children }: { children: React.ReactNode }) {
  const glowRef = useRef<HTMLSpanElement>(null);
  return (
    <div
      className="group relative"
      onPointerMove={(e) => {
        const style = glowRef.current?.style;
        if (!style || !canAnimate(e)) return;
        const box = e.currentTarget.getBoundingClientRect();
        style.setProperty("--x", `${e.clientX - box.left}px`);
        style.setProperty("--y", `${e.clientY - box.top}px`);
      }}
    >
      {children}
      <span
        ref={glowRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-2xl opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background:
            "radial-gradient(420px circle at var(--x, 50%) var(--y, 0px), #fff6dc, rgba(184,150,90,0.55) 45%, transparent 75%)",
          ...RING_MASK,
        }}
      />
    </div>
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

export default function StrukturPage() {
  const { user, isSignedIn } = useUser();
  const isAdmin = Boolean(
    user?.emailAddresses.some(
      (item) =>
        item.emailAddress.trim().toLowerCase() === ADMIN_EMAIL &&
        item.verification?.status === "verified",
    ),
  );

  const [data, setData] = useState<StructurePayload | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const busy = saving || uploading;

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      setData(await fetchStructure());
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Struktur gagal dimuat.");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const dialogOpen = isAdmin && draft !== null;
  useEffect(() => {
    if (dialogOpen) dialogRef.current?.showModal();
  }, [dialogOpen]);

  useEffect(() => {
    if (!notice || notice.tone === "error") return;
    const timer = setTimeout(() => setNotice(null), 7000);
    return () => clearTimeout(timer);
  }, [notice]);

  function openDraft(next: Partial<Draft> & Pick<Draft, "kind">) {
    setFormError(null);
    setNotice(null);
    setDraft({ role: "", name: "", photoUrl: "", focus: "", ...next });
  }

  function openOfficer(officer: Officer, divisionId?: string) {
    openDraft({
      kind: divisionId ? "officer" : "core",
      divisionId,
      officerId: officer.id,
      role: officer.role,
      name: isFilled(officer) ? officer.name : "",
      photoUrl: officer.photoUrl ?? "",
    });
  }

  const patchDraft = (patch: Partial<Draft>) =>
    setDraft((prev) => (prev ? { ...prev, ...patch } : prev));

  async function uploadPhoto(file: File | undefined) {
    if (!file) return;
    if (!PHOTO_TYPES.includes(file.type)) {
      setFormError("Format foto harus JPG, PNG, atau WebP.");
      return;
    }
    if (file.size > MAX_PHOTO_MB * 1024 * 1024) {
      setFormError(
        `Ukuran foto ${(file.size / 1024 / 1024).toFixed(1)} MB. Maksimal ${MAX_PHOTO_MB} MB.`,
      );
      return;
    }
    setUploading(true);
    setFormError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "structure");
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const result = parseJson(await res.text());
      if (!res.ok || !result?.url) {
        throw new Error(result?.error ?? `Gagal mengunggah foto (HTTP ${res.status}).`);
      }
      patchDraft({ photoUrl: result.url });
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Kesalahan saat mengunggah foto.",
      );
    } finally {
      setUploading(false);
    }
  }

  async function commit(remove = false) {
    if (!isAdmin || !draft || busy) return;
    if (
      !remove &&
      (!draft.name.trim() || (draft.kind !== "division" && !draft.role.trim()))
    ) {
      setFormError("Nama dan jabatan tidak boleh kosong.");
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      // Ambil data terbaru dulu agar perubahan dari perangkat lain tidak tertimpa.
      const next = applyDraft(await fetchStructure(), draft, remove);
      const res = await fetch("/api/structure", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
      });
      if (!res.ok) {
        throw new Error(
          parseJson(await res.text())?.error ??
            `Perubahan belum tersimpan (HTTP ${res.status}). Coba lagi.`,
        );
      }
      setData(next);
      setDraft(null);
      setNotice({
        tone: "success",
        text: remove ? "Pengurus dihapus dari struktur." : "Struktur pengurus tersimpan.",
      });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Kesalahan jaringan.");
    } finally {
      setSaving(false);
    }
  }

  const [chair, ...deputies] = data?.coreLeadership ?? [];

  // BPH biasanya berisi orang yang sama dengan pimpinan inti. Pengunjung hanya melihatnya
  // bila ada nama yang belum tampil di atas; admin selalu melihatnya.
  const coreNames = new Set(data?.coreLeadership.map((o) => o.name.trim().toLowerCase()));
  const divisions = (data?.divisions ?? []).filter(
    (div) =>
      isAdmin ||
      div.id !== "bph" ||
      div.officers.some(
        (o) => isFilled(o) && !coreNames.has(o.name.trim().toLowerCase()),
      ),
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
              const current = item.href === "/struktur";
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
          Struktur organisasi
        </h1>
        <p className="mt-3 max-w-prose text-base leading-relaxed text-slate-200">
          Susunan pimpinan dan bidang kepengurusan HMS UNTAG Samarinda.
          {PERIOD && ` ${PERIOD}.`}
        </p>
        {isAdmin && data && (
          <p className="mt-4 text-sm text-cyan-200">
            Anda masuk sebagai admin. Tombol ubah hanya terlihat oleh Anda.
          </p>
        )}

        {loadError ? (
          <div role="alert" className={`mt-10 max-w-xl p-6 ${PANEL}`}>
            <h2 className="text-lg font-semibold text-white">
              Struktur belum bisa ditampilkan
            </h2>
            <p className="mt-2 text-sm text-slate-300">{loadError}</p>
            <button
              type="button"
              onClick={() => void load()}
              className={`mt-5 ${SECONDARY_BUTTON}`}
            >
              Muat ulang
            </button>
          </div>
        ) : !data ? (
          <div role="status" className="mt-12 space-y-10">
            <span className="sr-only">Memuat struktur...</span>
            <div className="mx-auto h-64 max-w-xl rounded-2xl bg-white/5 motion-safe:animate-pulse" />
            <div className="h-28 rounded-2xl bg-white/5 motion-safe:animate-pulse" />
            <div className="h-56 rounded-2xl bg-white/5 motion-safe:animate-pulse" />
          </div>
        ) : (
          <>
            {/* Bagan pimpinan: garis penghubung digambar dengan elemen CSS */}
            <section aria-labelledby="pimpinan-judul" className="mt-12">
              <h2 id="pimpinan-judul" className="sr-only">
                Pimpinan inti
              </h2>
              {chair && (
                <div className="relative mx-auto max-w-xl">
                  <TiltCard metal="gold" maxTilt={9}>
                    <article className="flex items-center gap-5 p-5 sm:gap-7 sm:p-7">
                      <Avatar
                        officer={chair}
                        className="h-32 w-28 text-4xl shadow-2xl shadow-black/60 sm:h-52 sm:w-44 sm:text-6xl"
                      />
                      <div className="min-w-0">
                        <p className="text-base font-medium text-[#f3dfae]">
                          {chair.role}
                        </p>
                        <OfficerName
                          officer={chair}
                          className="mt-1.5 text-balance text-2xl leading-tight tracking-tight sm:text-3xl"
                        />
                        {isAdmin && (
                          <button
                            type="button"
                            aria-label={`Ubah ${chair.role}`}
                            onClick={() => openOfficer(chair)}
                            className={`mt-2 ${TEXT_BUTTON}`}
                          >
                            Ubah
                          </button>
                        )}
                      </div>
                    </article>
                  </TiltCard>
                  {deputies.length > 0 && (
                    <Joint className="-bottom-1.5 left-1/2 -translate-x-1/2" />
                  )}
                </div>
              )}

              {deputies.length > 0 && (
                <>
                  <div
                    aria-hidden="true"
                    className="mx-auto hidden h-8 w-0.5 bg-slate-300/70 md:block"
                  />
                  <ul
                    className="md:grid md:grid-cols-[repeat(var(--n),minmax(0,1fr))] md:gap-6"
                    style={{ "--n": deputies.length } as React.CSSProperties}
                  >
                    {deputies.map((officer, i) => (
                      <li
                        key={officer.id}
                        className="relative mx-auto max-w-md pt-8 md:mx-0 md:max-w-none"
                      >
                        <span
                          aria-hidden="true"
                          className="absolute left-1/2 top-0 h-8 w-0.5 -translate-x-1/2 bg-slate-300/70"
                        />
                        {deputies.length > 1 && (
                          <span
                            aria-hidden="true"
                            className={`absolute top-0 hidden h-0.5 bg-slate-300/70 md:block ${
                              i === 0 ? "left-1/2" : "-left-3"
                            } ${i === deputies.length - 1 ? "right-1/2" : "-right-3"}`}
                          />
                        )}
                        <div className="relative md:h-full">
                          <TiltCard metal="silver" maxTilt={10} className="md:h-full">
                            <article className="flex h-full items-center gap-4 p-4 lg:p-5">
                              <Avatar
                                officer={officer}
                                className="h-28 w-24 text-3xl shadow-xl shadow-black/50 md:h-24 md:w-20 lg:h-32 lg:w-28"
                              />
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-cyan-200">
                                  {officer.role}
                                </p>
                                <OfficerName
                                  officer={officer}
                                  className="mt-0.5 text-lg leading-snug lg:text-xl"
                                />
                                {isAdmin && (
                                  <button
                                    type="button"
                                    aria-label={`Ubah ${officer.role}`}
                                    onClick={() => openOfficer(officer)}
                                    className={TEXT_BUTTON}
                                  >
                                    Ubah
                                  </button>
                                )}
                              </div>
                            </article>
                          </TiltCard>
                          <Joint className="-top-1.5 left-1/2 -translate-x-1/2" />
                        </div>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </section>

            <section aria-labelledby="bidang-judul" className="mt-20 sm:mt-24">
              <h2
                id="bidang-judul"
                className="text-2xl font-semibold tracking-tight text-white sm:text-3xl"
              >
                Bidang kepengurusan
              </h2>
              <ul className="mt-6 space-y-6">
                {divisions.map((div, i) => {
                  const officers = isAdmin ? div.officers : div.officers.filter(isFilled);
                  return (
                    <li key={div.id} className="relative pl-7 sm:pl-10">
                      <span
                        aria-hidden="true"
                        className={`absolute left-[5px] w-0.5 bg-slate-300/70 ${
                          i === 0 ? "top-9" : "top-0"
                        } ${i === divisions.length - 1 ? (i === 0 ? "hidden" : "h-9") : "-bottom-6"}`}
                      />
                      <span
                        aria-hidden="true"
                        className="absolute left-1.5 top-9 h-0.5 w-[22px] bg-slate-300/70 sm:w-[34px]"
                      />
                      <Joint className="left-0 top-[31px]" />

                      <GlowPanel>
                        <article
                          className={`grid gap-x-10 gap-y-6 p-5 sm:p-6 lg:grid-cols-[1fr_1.7fr] ${PANEL}`}
                        >
                          <div>
                            <h3 className="text-xl font-semibold leading-snug text-white">
                              {div.name}
                            </h3>
                            <p className="mt-2 max-w-prose text-base leading-relaxed text-slate-300">
                              {div.focus}
                            </p>
                            {isAdmin && (
                              <div className="mt-2 flex flex-wrap gap-x-5">
                                <button
                                  type="button"
                                  aria-label={`Ubah bidang ${div.name}`}
                                  onClick={() =>
                                    openDraft({
                                      kind: "division",
                                      divisionId: div.id,
                                      name: div.name,
                                      focus: div.focus,
                                    })
                                  }
                                  className={TEXT_BUTTON}
                                >
                                  Ubah bidang
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Tambah pengurus ${div.name}`}
                                  onClick={() =>
                                    openDraft({
                                      kind: "officer",
                                      divisionId: div.id,
                                      role: "Anggota Bidang",
                                    })
                                  }
                                  className={TEXT_BUTTON}
                                >
                                  Tambah pengurus
                                </button>
                              </div>
                            )}
                          </div>

                          {officers.length === 0 ? (
                            <p className="text-base text-slate-300">
                              Susunan pengurus belum diisi.
                            </p>
                          ) : (
                            <ul className="grid content-start gap-x-8 gap-y-5 sm:grid-cols-2">
                              {officers.map((officer) => (
                                <li
                                  key={officer.id}
                                  className="flex min-w-0 items-center gap-4"
                                >
                                  <Avatar
                                    officer={officer}
                                    className="h-14 w-14 text-base"
                                  />
                                  <div className="min-w-0">
                                    <OfficerName
                                      officer={officer}
                                      className="text-base leading-snug"
                                    />
                                    <p className="mt-0.5 break-words text-sm text-slate-300">
                                      {officer.role}
                                    </p>
                                    {isAdmin && (
                                      <button
                                        type="button"
                                        aria-label={`Ubah ${officer.name}`}
                                        onClick={() => openOfficer(officer, div.id)}
                                        className={TEXT_BUTTON}
                                      >
                                        Ubah
                                      </button>
                                    )}
                                  </div>
                                </li>
                              ))}
                            </ul>
                          )}
                        </article>
                      </GlowPanel>
                    </li>
                  );
                })}
              </ul>
            </section>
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
        <dialog
          ref={dialogRef}
          aria-labelledby="dialog-judul"
          onCancel={(e) => {
            e.preventDefault();
            if (!busy) setDraft(null);
          }}
          className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-white/20 bg-[#0f212c] p-0 text-slate-100 shadow-2xl backdrop:bg-black/70"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void commit();
            }}
            className="space-y-5 p-5 sm:p-6"
          >
            <h2 id="dialog-judul" className="text-xl font-semibold text-white">
              {draft.kind === "division"
                ? "Ubah bidang"
                : draft.officerId
                  ? "Ubah pengurus"
                  : "Tambah pengurus"}
            </h2>

            <div>
              <label htmlFor="draft-name" className={LABEL}>
                {draft.kind === "division" ? "Nama bidang" : "Nama pengurus"}
              </label>
              <input
                id="draft-name"
                required
                autoComplete="off"
                value={draft.name}
                onChange={(e) => patchDraft({ name: e.target.value })}
                className={INPUT}
              />
            </div>

            {draft.kind === "division" ? (
              <div>
                <label htmlFor="draft-focus" className={LABEL}>
                  Fokus bidang
                </label>
                <textarea
                  id="draft-focus"
                  rows={3}
                  value={draft.focus}
                  onChange={(e) => patchDraft({ focus: e.target.value })}
                  className={`${INPUT} h-auto py-3`}
                />
              </div>
            ) : (
              <>
                <div>
                  <label htmlFor="draft-role" className={LABEL}>
                    Jabatan
                  </label>
                  <input
                    id="draft-role"
                    required
                    autoComplete="off"
                    value={draft.role}
                    onChange={(e) => patchDraft({ role: e.target.value })}
                    className={INPUT}
                  />
                </div>
                <div>
                  <p className={LABEL}>Foto</p>
                  <div className="flex flex-wrap items-center gap-4">
                    <Avatar
                      officer={{
                        id: "draft",
                        role: draft.role,
                        name: draft.name,
                        photoUrl: draft.photoUrl,
                      }}
                      className="h-20 w-20 text-2xl"
                    />
                    <div>
                      <div className="flex flex-wrap gap-3">
                        <label
                          className={`relative inline-flex min-h-[44px] items-center rounded-lg border border-white/25 bg-white/5 px-4 text-sm font-medium text-white focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-cyan-300 ${
                            busy
                              ? "cursor-not-allowed opacity-60"
                              : "cursor-pointer hover:bg-white/15"
                          }`}
                        >
                          {uploading
                            ? "Mengunggah..."
                            : draft.photoUrl
                              ? "Ganti foto"
                              : "Unggah foto"}
                          <input
                            id="draft-photo"
                            type="file"
                            accept={PHOTO_TYPES.join(",")}
                            disabled={busy}
                            onChange={(e) => {
                              void uploadPhoto(e.target.files?.[0]);
                              e.target.value = "";
                            }}
                            className="sr-only"
                          />
                        </label>
                        {draft.photoUrl && !busy && (
                          <button
                            type="button"
                            onClick={() => patchDraft({ photoUrl: "" })}
                            className={`min-h-[44px] rounded-lg px-3 text-sm font-medium text-slate-200 hover:bg-white/10 ${FOCUS_RING}`}
                          >
                            Hapus foto
                          </button>
                        )}
                      </div>
                      <p className="mt-2 text-sm text-slate-300">
                        JPG, PNG, atau WebP, maksimal {MAX_PHOTO_MB} MB.
                      </p>
                    </div>
                  </div>
                  <label htmlFor="draft-url" className={`mt-4 ${LABEL}`}>
                    Atau tautan foto (opsional)
                  </label>
                  <input
                    id="draft-url"
                    inputMode="url"
                    autoComplete="off"
                    value={draft.photoUrl}
                    onChange={(e) => patchDraft({ photoUrl: e.target.value })}
                    placeholder="https://..."
                    className={INPUT}
                  />
                </div>
              </>
            )}

            {formError && (
              <p
                role="alert"
                className={`rounded-lg border px-4 py-3 text-sm ${NOTICE_STYLES.error}`}
              >
                {formError}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-white/15 pt-5">
              {draft.kind === "officer" && draft.officerId && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    if (
                      window.confirm(`Hapus ${draft.name || "posisi ini"} dari struktur?`)
                    ) {
                      void commit(true);
                    }
                  }}
                  className={`mr-auto min-h-[44px] rounded-lg px-3 text-sm font-medium text-rose-200 hover:bg-rose-400/15 disabled:opacity-60 ${FOCUS_RING}`}
                >
                  Hapus
                </button>
              )}
              <button
                type="button"
                disabled={busy}
                onClick={() => setDraft(null)}
                className={SECONDARY_BUTTON}
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={busy}
                className={`min-h-[44px] rounded-lg bg-white px-6 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-50 disabled:cursor-not-allowed disabled:opacity-60 ${FOCUS_RING}`}
              >
                {saving ? "Menyimpan..." : "Simpan"}
              </button>
            </div>
          </form>
        </dialog>
      )}
    </div>
  );
}
