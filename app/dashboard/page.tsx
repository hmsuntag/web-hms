"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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

// Ubah sesuai daftar divisi resmi HMS. Hanya saran, anggota tetap bisa mengetik bebas.
const DIVISION_SUGGESTIONS = ["Minat Bakat", "PSDM"];

const MAX_PHOTO_MB = 4;
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

const EMPTY_FORM: MemberForm = {
  fullName: "",
  nim: "",
  batchYear: "",
  division: "",
  status: "Aktif",
  avatarUrl: "",
};

type FieldErrors = Partial<Record<"fullName" | "nim" | "batchYear", string>>;
type Snapshot = { form: MemberForm; email: string | null };

const STATUS_OPTIONS: MemberForm["status"][] = ["Aktif", "Alumni"];

const NOTICE_STYLES: Record<Notice["tone"], string> = {
  success: "border-emerald-400/40 bg-[#0b2a26] text-emerald-100",
  info: "border-cyan-400/40 bg-[#0b2733] text-cyan-100",
  error: "border-rose-400/50 bg-[#33151f] text-rose-100",
};

const FOCUS_RING =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300";

const GLASS =
  "border border-white/15 bg-white/[0.06] shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_24px_60px_-24px_rgba(0,0,0,0.7)] backdrop-blur-xl";

const PANEL = `rounded-2xl ${GLASS}`;

const LABEL = "mb-2 block text-sm font-medium text-slate-200";

// text-base di ponsel mencegah iOS Safari melakukan zoom otomatis saat input difokus.
const INPUT =
  "h-12 w-full scroll-mb-40 scroll-mt-24 rounded-lg border border-white/20 bg-black/30 px-3.5 text-base text-white placeholder:text-slate-400 outline-none transition-colors hover:border-white/35 focus:border-cyan-300 focus:ring-2 focus:ring-cyan-300/25 aria-[invalid=true]:border-rose-400 sm:text-sm";

const SECONDARY_BUTTON = `inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-lg border border-white/25 bg-white/5 px-4 text-sm font-medium text-white transition-colors hover:bg-white/15 ${FOCUS_RING}`;

function parseJson(text: string) {
  try {
    return text ? JSON.parse(text) : null;
  } catch {
    return null;
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function toSnapshot(member: any, fallbackEmail: string): Snapshot {
  if (!member) return { form: EMPTY_FORM, email: null };
  const verified = Boolean(
    member.emailVerified ?? member.isVerified ?? member.emailVerifiedAt,
  );
  const email = String(member.email ?? member.verifiedEmail ?? fallbackEmail)
    .trim()
    .toLowerCase();
  return {
    form: {
      fullName: member.fullName ?? member.namaLengkap ?? "",
      nim: String(member.nim ?? ""),
      batchYear: String(member.batchYear ?? member.angkatan ?? ""),
      division: member.division ?? member.divisi ?? "",
      status: member.status === "Alumni" ? "Alumni" : "Aktif",
      avatarUrl: member.avatarUrl ?? "",
    },
    email: verified && email ? email : null,
  };
}

function validate(form: MemberForm): FieldErrors {
  const errors: FieldErrors = {};
  if (form.fullName.trim().length < 3)
    errors.fullName = "Isi nama lengkap, minimal 3 huruf.";
  if (!/^[0-9A-Za-z.\-/]{5,25}$/.test(form.nim.trim()))
    errors.nim = "Isi NIM 5-25 karakter tanpa spasi.";
  const year = form.batchYear.trim();
  const maxYear = new Date().getFullYear() + 1;
  if (year && (!/^\d{4}$/.test(year) || Number(year) < 1960 || Number(year) > maxYear))
    errors.batchYear = `Isi tahun 4 angka, antara 1960 dan ${maxYear}.`;
  return errors;
}

/** Menggambar kartu anggota 1600x1010 (rasio kartu ID) lalu mengunduhnya sebagai PNG. */
async function downloadCard(form: MemberForm): Promise<{ photoMissing: boolean }> {
  const canvas = document.createElement("canvas");
  canvas.width = 1600;
  canvas.height = 1010;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Browser ini tidak mendukung pembuatan gambar.");
  const family = getComputedStyle(document.body).fontFamily || "sans-serif";

  ctx.fillStyle = "#081018";
  ctx.fillRect(0, 0, 1600, 1010);
  for (const [x, y, radius, color] of [
    [150, 420, 950, "20,101,122"],
    [1500, 960, 850, "36,80,127"],
    [1250, 0, 600, "107,90,63"],
  ] as const) {
    const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
    glow.addColorStop(0, `rgba(${color},0.95)`);
    glow.addColorStop(1, `rgba(${color},0)`);
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 1600, 1010);
  }
  ctx.strokeStyle = "rgba(255,255,255,0.13)";
  ctx.lineWidth = 2;
  for (let radius = 180; radius <= 1500; radius += 120) {
    ctx.beginPath();
    ctx.arc(1360, 60, radius, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Teks mengecil bila terlalu panjang, lalu dipotong dengan elipsis.
  const write = (
    text: string,
    x: number,
    y: number,
    max: number,
    size: number,
    weight: number,
    color: string,
  ) => {
    ctx.fillStyle = color;
    let px = size;
    do ctx.font = `${weight} ${px}px ${family}`;
    while (ctx.measureText(text).width > max && (px -= 2) > size * 0.6);
    let out = text;
    while (out.length > 1 && ctx.measureText(out).width > max) {
      out = `${out.replace(/…$/, "").slice(0, -1)}…`;
    }
    ctx.fillText(out, x, y);
  };

  write("HMS UNTAG Samarinda", 90, 135, 1000, 48, 600, "#ffffff");
  write("Kartu Anggota", 90, 190, 1000, 34, 400, "#cbd5e1");

  let photoMissing = false;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(90, 270, 460, 610, 28);
  ctx.clip();
  ctx.fillStyle = "rgba(0,0,0,0.3)";
  ctx.fillRect(90, 270, 460, 610);
  let drawn = false;
  if (form.avatarUrl) {
    try {
      const res = await fetch(form.avatarUrl, { cache: "reload" });
      if (!res.ok) throw new Error();
      const image = await createImageBitmap(await res.blob());
      const scale = Math.max(460 / image.width, 610 / image.height);
      const w = image.width * scale;
      const h = image.height * scale;
      ctx.drawImage(image, 90 + (460 - w) / 2, 270 + (610 - h) / 2, w, h);
      drawn = true;
    } catch {
      photoMissing = true;
    }
  }
  if (!drawn) {
    ctx.textAlign = "center";
    write(
      form.fullName.trim().charAt(0).toUpperCase() || "?",
      320,
      650,
      460,
      220,
      600,
      "#e2e8f0",
    );
    ctx.textAlign = "left";
  }
  ctx.restore();

  write(form.fullName, 630, 375, 880, 84, 600, "#ffffff");
  write(`NIM ${form.nim}`, 630, 450, 880, 42, 400, "#e2e8f0");
  ctx.fillStyle = "rgba(255,255,255,0.2)";
  ctx.fillRect(630, 690, 880, 2);
  [
    ["Angkatan", form.batchYear, 630, 220],
    ["Divisi", form.division, 890, 340],
    ["Status", form.status, 1270, 240],
  ].forEach(([label, value, x, max]) => {
    write(String(label), Number(x), 765, Number(max), 32, 400, "#cbd5e1");
    write(String(value || "-"), Number(x), 825, Number(max), 44, 600, "#ffffff");
  });

  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/png"));
  if (!blob) throw new Error("Kartu gagal dibuat.");
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `kartu-hms-${form.nim.replace(/[^0-9A-Za-z-]/g, "-")}.png`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return { photoMissing };
}

// Efek gerak hanya untuk mouse, dan mati bila pengguna memilih "kurangi gerakan".
function canAnimate(e: React.PointerEvent) {
  return (
    e.pointerType === "mouse" &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** Tombol di dalamnya tertarik ke arah kursor, maksimal 10px. */
function Magnetic({
  children,
  className = "",
  disabled = false,
}: {
  children: React.ReactNode;
  className?: string;
  disabled?: boolean;
}) {
  const innerRef = useRef<HTMLSpanElement>(null);

  function move(x: number, y: number) {
    if (innerRef.current) {
      innerRef.current.style.transform = x || y ? `translate(${x}px, ${y}px)` : "";
    }
  }

  // Bila tombol menjadi nonaktif saat kursor di atasnya, kembalikan posisinya.
  useEffect(() => {
    if (disabled) move(0, 0);
  }, [disabled]);

  return (
    <span
      onPointerMove={(e) => {
        if (disabled || !canAnimate(e)) return;
        const box = e.currentTarget.getBoundingClientRect();
        const dx = (e.clientX - box.left) / box.width - 0.5;
        const dy = (e.clientY - box.top) / box.height - 0.5;
        const limit = (n: number) => Math.max(-10, Math.min(10, n * 20));
        move(limit(dx), limit(dy));
      }}
      onPointerLeave={() => move(0, 0)}
      className={`relative inline-flex before:absolute before:-inset-3 before:content-[''] ${className}`}
    >
      <span
        ref={innerRef}
        className="relative inline-flex w-full transition-transform duration-300 ease-out"
      >
        {children}
      </span>
    </span>
  );
}

/** Pantulan cahaya yang mengikuti kursor. Nilainya diatur oleh TiltCard. */
function Glare() {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300"
      style={{
        opacity: "var(--lift, 0)",
        background:
          "radial-gradient(circle at var(--gx, 50%) var(--gy, 50%), rgba(255,255,255,0.25), transparent 60%)",
      }}
    />
  );
}

/** Kartu yang miring mengikuti kursor, maksimal 10 derajat, dengan pantulan cahaya. */
function TiltCard({ children }: { children: React.ReactNode }) {
  const cardRef = useRef<HTMLDivElement>(null);

  function setTilt(rx: number, ry: number, gx: number, gy: number, lift: number) {
    const style = cardRef.current?.style;
    if (!style) return;
    style.setProperty("--rx", `${rx}deg`);
    style.setProperty("--ry", `${ry}deg`);
    style.setProperty("--gx", `${gx}%`);
    style.setProperty("--gy", `${gy}%`);
    style.setProperty("--lift", String(lift));
  }

  return (
    <div
      onPointerMove={(e) => {
        if (!canAnimate(e)) return;
        const box = e.currentTarget.getBoundingClientRect();
        const x = Math.max(0, Math.min(1, (e.clientX - box.left) / box.width));
        const y = Math.max(0, Math.min(1, (e.clientY - box.top) / box.height));
        setTilt((0.5 - y) * 20, (x - 0.5) * 20, x * 100, y * 100, 1);
      }}
      onPointerLeave={() => setTilt(0, 0, 50, 50, 0)}
      style={{ perspective: "1000px" }}
    >
      <div
        ref={cardRef}
        className="relative transition-transform duration-200 ease-out"
        style={{
          transform: "rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg))",
          transformStyle: "preserve-3d",
        }}
      >
        <div aria-hidden="true" className={`absolute inset-0 rounded-2xl ${GLASS}`}>
          <Glare />
        </div>
        {children}
      </div>
    </div>
  );
}

/** Latar diam di belakang kaca. Tanpa warna dan garis ini, transparansi tidak terlihat. */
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

export default function DashboardPage() {
  const router = useRouter();
  const { user, isLoaded } = useUser();
  const clerkEmail = user?.primaryEmailAddress?.emailAddress || "";
  const clerkName = user?.fullName || "Pengurus HMS";

  const [form, setForm] = useState<MemberForm>(EMPTY_FORM);
  const [saved, setSaved] = useState<Snapshot>({ form: EMPTY_FORM, email: null });
  const [verifiedEmail, setVerifiedEmail] = useState<string | null>(null);
  const [showOtpBox, setShowOtpBox] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  const [loadError, setLoadError] = useState<string | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [preview, setPreview] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const dirty =
    JSON.stringify(form) !== JSON.stringify(saved.form) || verifiedEmail !== saved.email;
  const canSave = Boolean(verifiedEmail) && !saving && !uploading;

  // 404 berarti anggota baru. Kegagalan lain harus terlihat, supaya formulir kosong
  // tidak menimpa data lama.
  const loadMember = useCallback(async () => {
    const res = await fetch("/api/members", { cache: "no-store" });
    if (res.status === 404) return null;
    if (res.status === 401) throw new Error("Sesi Anda berakhir. Silakan masuk kembali.");
    if (!res.ok) throw new Error(`Data gagal dimuat (HTTP ${res.status}).`);
    const text = await res.text();
    const data = parseJson(text);
    if (text && !data) throw new Error("Jawaban server tidak bisa dibaca.");
    return data?.member ?? null;
  }, []);

  const initialize = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const snapshot = toSnapshot(await loadMember(), clerkEmail);
      setForm(snapshot.form);
      setVerifiedEmail(snapshot.email);
      setSaved(snapshot);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Data gagal dimuat.");
    } finally {
      setLoading(false);
    }
  }, [loadMember, clerkEmail]);

  // Tunggu Clerk siap agar data tidak dimuat dua kali dan menimpa isian.
  useEffect(() => {
    if (isLoaded) void initialize();
  }, [isLoaded, initialize]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  useEffect(() => {
    if (!notice || notice.tone === "error") return;
    const timer = setTimeout(() => setNotice(null), 7000);
    return () => clearTimeout(timer);
  }, [notice]);

  // Ctrl+S atau Cmd+S menyimpan formulir.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "s") return;
      e.preventDefault();
      if (dirty && canSave) formRef.current?.requestSubmit();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dirty, canSave]);

  function update(patch: Partial<MemberForm>) {
    setForm((prev) => ({ ...prev, ...patch }));
    setErrors((prev) => {
      const next = { ...prev };
      for (const key of Object.keys(patch)) delete next[key as keyof FieldErrors];
      return next;
    });
  }

  // Konfirmasi sebelum pindah halaman lewat tautan saat ada perubahan.
  function guardLinks(e: React.MouseEvent) {
    if (!dirty || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const link = (e.target as Element).closest?.("a[href]");
    if (!link || link.getAttribute("target") === "_blank") return;
    if (!window.confirm("Perubahan belum disimpan. Tinggalkan halaman ini?")) {
      e.preventDefault();
      e.stopPropagation();
    }
  }

  async function uploadAvatar(file: File | undefined) {
    if (!file || uploading || saving) return;
    if (!PHOTO_TYPES.includes(file.type)) {
      setNotice({ tone: "error", text: "Format foto harus JPG, PNG, atau WebP." });
      return;
    }
    if (file.size > MAX_PHOTO_MB * 1024 * 1024) {
      setNotice({
        tone: "error",
        text: `Ukuran foto ${(file.size / 1024 / 1024).toFixed(1)} MB. Maksimal ${MAX_PHOTO_MB} MB.`,
      });
      return;
    }

    const localUrl = URL.createObjectURL(file);
    setPreview(localUrl);
    setUploading(true);
    setNotice(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "avatars");
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = parseJson(await res.text());
      if (!res.ok || !data?.url) {
        throw new Error(data?.error ?? `Gagal mengunggah foto (HTTP ${res.status}).`);
      }
      update({ avatarUrl: data.url });
      setNotice({
        tone: "info",
        text: "Foto terunggah. Simpan biodata agar foto tersimpan.",
      });
    } catch (err) {
      setNotice({
        tone: "error",
        text: err instanceof Error ? err.message : "Kesalahan saat mengunggah.",
      });
    } finally {
      setPreview(null);
      URL.revokeObjectURL(localUrl);
      setUploading(false);
    }
  }

  function resetForm() {
    setForm(saved.form);
    setVerifiedEmail(saved.email);
    setErrors({});
    setNotice(null);
  }

  async function handleDownload() {
    setDownloading(true);
    try {
      const { photoMissing } = await downloadCard(saved.form);
      setNotice(
        photoMissing
          ? {
              tone: "info",
              text: "Kartu terunduh tanpa foto karena file foto tidak bisa dibaca.",
            }
          : { tone: "success", text: "Kartu anggota terunduh." },
      );
    } catch (err) {
      setNotice({
        tone: "error",
        text: err instanceof Error ? err.message : "Kartu gagal dibuat.",
      });
    } finally {
      setDownloading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (saving || uploading) return;
    if (!verifiedEmail) {
      setNotice({
        tone: "error",
        text: "Verifikasi OTP email terlebih dahulu sebelum menyimpan biodata.",
      });
      return;
    }

    const found = validate(form);
    setErrors(found);
    const firstError = Object.keys(found)[0];
    if (firstError) {
      const field = document.getElementById(firstError);
      field?.scrollIntoView({ block: "center" });
      field?.focus({ preventScroll: true });
      return;
    }

    const submitted: MemberForm = {
      ...form,
      fullName: form.fullName.trim(),
      nim: form.nim.trim(),
      batchYear: form.batchYear.trim(),
      division: form.division.trim(),
    };
    setForm(submitted);
    setSaving(true);
    setNotice(null);

    try {
      const res = await fetch("/api/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...submitted,
          email: verifiedEmail,
          verifiedEmail,
          emailVerified: true,
        }),
      });
      const raw = await res.text();
      if (!res.ok) {
        throw new Error(parseJson(raw)?.error ?? `Gagal menyimpan (HTTP ${res.status}).`);
      }

      setSaved({ form: submitted, email: verifiedEmail });
      setShowOtpBox(false);

      // Pastikan server benar-benar mencatat verifikasi, bukan hanya biodata.
      const refreshed = await loadMember().catch(() => undefined);
      if (refreshed !== undefined && !toSnapshot(refreshed, verifiedEmail).email) {
        setNotice({
          tone: "error",
          text: "Biodata tersimpan, tetapi status verifikasi email tidak tercatat di server.",
        });
      } else {
        setNotice({ tone: "success", text: "Biodata tersimpan." });
      }
      router.refresh();
    } catch (err) {
      setNotice({
        tone: "error",
        text: err instanceof Error ? err.message : "Kesalahan jaringan.",
      });
    } finally {
      setSaving(false);
    }
  }

  const photo = preview ?? form.avatarUrl;
  const checklist = [
    { id: "verifikasi", label: "Verifikasi email", done: Boolean(verifiedEmail) },
    { id: "foto", label: "Foto profil", done: Boolean(form.avatarUrl) },
    { id: "fullName", label: "Nama lengkap", done: Boolean(form.fullName.trim()) },
    { id: "nim", label: "NIM", done: Boolean(form.nim.trim()) },
    { id: "batchYear", label: "Angkatan", done: Boolean(form.batchYear.trim()) },
    { id: "division", label: "Divisi", done: Boolean(form.division.trim()) },
  ];
  const doneCount = checklist.filter((item) => item.done).length;
  const cardBlocker =
    !saved.email || !saved.form.nim
      ? "Kartu bisa diunduh setelah email terverifikasi dan biodata tersimpan."
      : dirty
        ? "Simpan perubahan dulu agar kartu memuat data terbaru."
        : null;

  const initial = form.fullName.trim().charAt(0).toUpperCase();

  return (
    <div
      onClickCapture={guardLinks}
      className="relative isolate min-h-screen bg-[#081018] text-slate-100"
    >
      <Backdrop />

      {/* Notifikasi melayang agar terlihat dari posisi gulir mana pun */}
      <div className="pointer-events-none fixed inset-x-4 top-4 z-50 flex justify-end sm:left-auto sm:right-6 sm:top-20 sm:w-96">
        {notice && (
          <div
            role={notice.tone === "error" ? "alert" : "status"}
            className={`pointer-events-auto flex w-full items-start gap-3 rounded-xl border py-2 pl-4 pr-2 text-sm shadow-2xl shadow-black/60 ${NOTICE_STYLES[notice.tone]}`}
          >
            <p className="min-w-0 flex-1 break-words py-3">{notice.text}</p>
            <button
              type="button"
              aria-label="Tutup notifikasi"
              onClick={() => setNotice(null)}
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg hover:bg-white/10 ${FOCUS_RING}`}
            >
              <svg
                aria-hidden="true"
                width="16"
                height="16"
                viewBox="0 0 16 16"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
              >
                <path d="M3 3l10 10M13 3L3 13" />
              </svg>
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
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`flex min-h-[44px] items-center rounded-lg px-3 text-sm text-slate-200 transition-colors hover:bg-white/10 hover:text-white ${FOCUS_RING}`}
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
        <p className="mt-2 text-base text-slate-300">Kelola biodata keanggotaan HMS.</p>

        {loading ? (
          <div
            role="status"
            className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[340px_minmax(0,1fr)]"
          >
            <span className="sr-only">Memuat data...</span>
            <div className="h-80 rounded-2xl bg-white/5 motion-safe:animate-pulse" />
            <div className="h-[28rem] rounded-2xl bg-white/5 motion-safe:animate-pulse" />
          </div>
        ) : loadError ? (
          <div role="alert" className={`mt-8 max-w-xl p-6 ${PANEL}`}>
            <h2 className="text-lg font-semibold text-white">
              Biodata belum bisa ditampilkan
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              {loadError} Formulir ditahan supaya data lama Anda tidak tertimpa.
            </p>
            <button
              type="button"
              onClick={() => void initialize()}
              className={`mt-5 ${SECONDARY_BUTTON}`}
            >
              Muat ulang data
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 items-start gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
            {/* Kartu anggota: ikut berubah saat formulir diisi */}
            <section aria-label="Pratinjau kartu anggota" className="lg:sticky lg:top-24">
              <TiltCard>
                <div
                  className="relative flex items-center gap-5 p-5 transition-transform duration-200 ease-out lg:block"
                  style={{ transform: "translateZ(calc(var(--lift, 0) * 32px))" }}
                >
                  <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-xl shadow-2xl shadow-black/50 lg:h-[298px] lg:w-full">
                    {photo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={photo}
                        alt="Foto profil"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div
                        aria-hidden="true"
                        className="flex h-full w-full items-center justify-center rounded-xl border border-white/15 bg-black/20 text-5xl font-semibold text-white/80 lg:text-8xl"
                      >
                        {initial || "?"}
                      </div>
                    )}
                    {uploading && (
                      <span className="absolute inset-0 flex items-center justify-center bg-black/60 text-sm font-medium text-white">
                        Mengunggah...
                      </span>
                    )}
                    <Glare />
                  </div>
                  <div className="min-w-0 lg:mt-5">
                    <p className="break-words text-xl font-semibold leading-snug text-white lg:text-2xl">
                      {form.fullName || "Nama belum diisi"}
                    </p>
                    <p className="mt-1 break-words text-sm tabular-nums text-slate-200">
                      {form.nim ? `NIM ${form.nim}` : "NIM belum diisi"}
                    </p>
                  </div>
                </div>

                <dl
                  className="relative mx-5 grid grid-cols-3 gap-3 border-t border-white/15 py-4 text-sm transition-transform duration-200 ease-out"
                  style={{ transform: "translateZ(calc(var(--lift, 0) * 16px))" }}
                >
                  {[
                    { label: "Angkatan", value: form.batchYear },
                    { label: "Divisi", value: form.division },
                    { label: "Status", value: form.status },
                  ].map((item) => (
                    <div key={item.label} className="min-w-0">
                      <dt className="text-slate-300">{item.label}</dt>
                      <dd className="mt-0.5 break-words font-medium tabular-nums text-white">
                        {item.value || "-"}
                      </dd>
                    </div>
                  ))}
                </dl>
              </TiltCard>

              <button
                type="button"
                onClick={handleDownload}
                disabled={Boolean(cardBlocker) || downloading}
                aria-describedby={cardBlocker ? "kartu-bantuan" : undefined}
                className={`mt-4 w-full disabled:cursor-not-allowed disabled:border-white/10 disabled:text-slate-400 disabled:hover:bg-white/5 ${SECONDARY_BUTTON}`}
              >
                {downloading ? "Membuat kartu..." : "Unduh kartu (PNG)"}
              </button>
              {cardBlocker && (
                <p id="kartu-bantuan" className="mt-2 text-sm text-slate-300">
                  {cardBlocker}
                </p>
              )}
            </section>

            <div className="min-w-0 space-y-6">
              {doneCount < checklist.length && (
                <section
                  aria-labelledby="lengkap-judul"
                  className={`p-5 sm:px-6 ${PANEL}`}
                >
                  <div className="flex items-baseline justify-between gap-4">
                    <h2 id="lengkap-judul" className="text-base font-semibold text-white">
                      Kelengkapan profil
                    </h2>
                    <p className="text-sm tabular-nums text-slate-200">
                      {doneCount} dari {checklist.length}
                    </p>
                  </div>
                  <div aria-hidden="true" className="mt-3 grid grid-cols-6 gap-1.5">
                    {checklist.map((item, i) => (
                      <span
                        key={item.id}
                        className={`h-1.5 rounded-full transition-colors duration-300 ${
                          i < doneCount ? "bg-cyan-300" : "bg-white/15"
                        }`}
                      />
                    ))}
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-x-5 text-sm">
                    <span className="text-slate-300">Belum diisi:</span>
                    {checklist
                      .filter((item) => !item.done)
                      .map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            const target = document.getElementById(item.id);
                            target?.scrollIntoView({ block: "center" });
                            target?.focus({ preventScroll: true });
                          }}
                          className={`min-h-[44px] rounded text-white underline decoration-white/40 underline-offset-4 hover:decoration-white ${FOCUS_RING}`}
                        >
                          {item.label}
                        </button>
                      ))}
                  </div>
                </section>
              )}

              <section
                id="verifikasi"
                tabIndex={-1}
                aria-labelledby="verifikasi-judul"
                className={`outline-none ${PANEL}`}
              >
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
                      {verifiedEmail
                        ? "Email terverifikasi"
                        : "Email belum terverifikasi"}
                    </h2>
                    <p className="mt-1 break-words text-sm text-slate-300">
                      {verifiedEmail ?? "Masukkan kode OTP agar biodata bisa disimpan."}
                    </p>
                  </div>
                  {verifiedEmail && (
                    <Magnetic>
                      <button
                        type="button"
                        onClick={() => setShowOtpBox((open) => !open)}
                        className={SECONDARY_BUTTON}
                      >
                        {showOtpBox ? "Batal" : "Verifikasi Ulang"}
                      </button>
                    </Magnetic>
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

              <form ref={formRef} noValidate onSubmit={handleSubmit} className={PANEL}>
                <div className="space-y-6 p-5 sm:p-6">
                  <h2 className="text-lg font-semibold text-white">Biodata</h2>

                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragging(true);
                    }}
                    onDragLeave={(e) => {
                      if (!e.currentTarget.contains(e.relatedTarget as Node | null))
                        setDragging(false);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragging(false);
                      void uploadAvatar(e.dataTransfer.files[0]);
                    }}
                    className={`flex flex-wrap items-center justify-between gap-4 rounded-xl border border-dashed p-4 transition-colors ${
                      dragging ? "border-cyan-300 bg-cyan-300/10" : "border-white/25"
                    }`}
                  >
                    <div>
                      <p className="text-sm font-medium text-slate-200">Foto profil</p>
                      <p id="foto-bantuan" className="mt-1 text-sm text-slate-300">
                        JPG, PNG, atau WebP, maksimal {MAX_PHOTO_MB} MB.
                        <span className="hidden sm:inline">
                          {" "}
                          Bisa ditarik ke kotak ini.
                        </span>
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      {form.avatarUrl && !uploading && (
                        <button
                          type="button"
                          onClick={() => update({ avatarUrl: "" })}
                          className={`min-h-[44px] rounded-lg px-3 text-sm font-medium text-slate-200 hover:bg-white/10 hover:text-white ${FOCUS_RING}`}
                        >
                          Hapus foto
                        </button>
                      )}
                      <Magnetic disabled={uploading}>
                        <label
                          className={`relative inline-flex min-h-[44px] items-center justify-center rounded-lg border border-white/25 bg-white/5 px-4 text-sm font-medium text-white transition-colors focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-cyan-300 ${
                            uploading
                              ? "cursor-not-allowed opacity-60"
                              : "cursor-pointer hover:bg-white/15"
                          }`}
                        >
                          {uploading
                            ? "Mengunggah foto..."
                            : form.avatarUrl
                              ? "Ganti foto"
                              : "Unggah foto"}
                          <input
                            id="foto"
                            type="file"
                            accept={PHOTO_TYPES.join(",")}
                            aria-describedby="foto-bantuan"
                            disabled={uploading}
                            onChange={(e) => {
                              void uploadAvatar(e.target.files?.[0]);
                              e.target.value = "";
                            }}
                            className="sr-only"
                          />
                        </label>
                      </Magnetic>
                    </div>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label htmlFor="fullName" className={LABEL}>
                        Nama lengkap
                      </label>
                      <input
                        id="fullName"
                        aria-invalid={Boolean(errors.fullName)}
                        aria-describedby={errors.fullName ? "fullName-error" : undefined}
                        required
                        autoComplete="name"
                        value={form.fullName}
                        onChange={(e) => update({ fullName: e.target.value })}
                        className={INPUT}
                      />
                      {errors.fullName && (
                        <p id="fullName-error" className="mt-2 text-sm text-rose-200">
                          {errors.fullName}
                        </p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="nim" className={LABEL}>
                        NIM
                      </label>
                      <input
                        id="nim"
                        aria-invalid={Boolean(errors.nim)}
                        aria-describedby={errors.nim ? "nim-error" : undefined}
                        required
                        autoComplete="off"
                        value={form.nim}
                        onChange={(e) => update({ nim: e.target.value })}
                        className={`${INPUT} tabular-nums`}
                      />
                      {errors.nim && (
                        <p id="nim-error" className="mt-2 text-sm text-rose-200">
                          {errors.nim}
                        </p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="batchYear" className={LABEL}>
                        Angkatan
                      </label>
                      <input
                        id="batchYear"
                        aria-invalid={Boolean(errors.batchYear)}
                        aria-describedby={
                          errors.batchYear ? "batchYear-error" : undefined
                        }
                        inputMode="numeric"
                        maxLength={4}
                        value={form.batchYear}
                        onChange={(e) => update({ batchYear: e.target.value })}
                        placeholder="Contoh: 2025"
                        className={`${INPUT} tabular-nums`}
                      />
                      {errors.batchYear && (
                        <p id="batchYear-error" className="mt-2 text-sm text-rose-200">
                          {errors.batchYear}
                        </p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="division" className={LABEL}>
                        Divisi
                      </label>
                      <input
                        id="division"
                        list="daftar-divisi"
                        value={form.division}
                        onChange={(e) => update({ division: e.target.value })}
                        placeholder="Contoh: PSDM"
                        className={INPUT}
                      />
                      <datalist id="daftar-divisi">
                        {DIVISION_SUGGESTIONS.map((name) => (
                          <option key={name} value={name} />
                        ))}
                      </datalist>
                    </div>

                    <fieldset className="min-w-0">
                      <legend className={LABEL}>Status</legend>
                      <div className="grid h-12 grid-cols-2 gap-1 rounded-lg border border-white/20 bg-black/30 p-1">
                        {STATUS_OPTIONS.map((status) => (
                          <label key={status} className="relative cursor-pointer">
                            <input
                              type="radio"
                              name="status"
                              value={status}
                              checked={form.status === status}
                              onChange={() => update({ status })}
                              className="peer sr-only"
                            />
                            <span className="flex h-full items-center justify-center rounded-md text-sm font-medium text-slate-300 transition-colors hover:text-white peer-checked:bg-white/20 peer-checked:text-white peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-cyan-300">
                              {status}
                            </span>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  </div>
                </div>

                <div
                  className={`flex flex-wrap items-center justify-end gap-3 rounded-b-2xl border-t border-white/10 p-4 sm:px-6 ${
                    dirty ? "sticky bottom-0 z-10 bg-[#0f212c]" : ""
                  }`}
                >
                  {dirty && (
                    <div className="flex w-full items-center justify-between gap-3 sm:mr-auto sm:w-auto">
                      <p className="text-sm text-slate-200">
                        Ada perubahan belum disimpan
                      </p>
                      <button
                        type="button"
                        onClick={resetForm}
                        disabled={saving || uploading}
                        className={`min-h-[44px] rounded-lg px-3 text-sm font-medium text-white underline underline-offset-4 disabled:opacity-60 ${FOCUS_RING}`}
                      >
                        Batalkan
                      </button>
                    </div>
                  )}
                  <Magnetic disabled={!canSave || !dirty} className="w-full sm:w-auto">
                    <button
                      disabled={!canSave || !dirty}
                      type="submit"
                      className={`min-h-[48px] w-full rounded-lg bg-white px-7 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-50 disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-slate-300 ${FOCUS_RING}`}
                    >
                      {saving
                        ? "Menyimpan..."
                        : !verifiedEmail
                          ? "Verifikasi OTP Dulu untuk Simpan"
                          : !dirty
                            ? "Sudah Tersimpan"
                            : "Simpan Biodata"}
                    </button>
                  </Magnetic>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
