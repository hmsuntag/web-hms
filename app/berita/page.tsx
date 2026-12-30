"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { UserButton, useUser } from "@clerk/nextjs";

type PostItem = {
  id: number;
  title: string;
  category: string;
  excerpt: string;
  content: string;
  imageUrl?: string | null;
  authorName: string;
  createdAt?: string;
  isOwner?: boolean;
};

type Notice = { tone: "success" | "info" | "error"; text: string };

type Draft = {
  id: number | null; // null berarti berita baru.
  title: string;
  category: string;
  content: string;
  imageUrl: string;
};

// Hanya mengatur tombol yang terlihat. Izin sebenarnya wajib diperiksa di server.
const ADMIN_EMAIL = "hmsuntag@gmail.com";

const ALL = "Semua";
const CATEGORIES = ["Pengumuman", "Kegiatan", "Akademik", "Divisi"];
const PAGE_SIZE = 10;

const MAX_PHOTO_MB = 4;
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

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

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Makassar",
});

function formatDate(value?: string) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : dateFormat.format(date);
}

/** Tautan tiap berita berbentuk /berita#berita-12. */
const postHash = (id: number) => `#berita-${id}`;
function readHash() {
  const match = window.location.hash.match(/^#berita-(\d+)$/);
  return match ? Number(match[1]) : null;
}

/** Mengubah alamat http(s) di dalam teks menjadi tautan yang bisa diklik. */
function RichText({ text }: { text: string }) {
  return (
    <div className="whitespace-pre-line break-words text-base leading-[1.75] text-slate-100">
      {text.split(/(https?:\/\/[^\s<>"]*[^\s<>".,;:!?)])/g).map((part, i) =>
        i % 2 ? (
          <a
            key={i}
            href={part}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className={`rounded text-cyan-200 underline underline-offset-4 ${FOCUS_RING}`}
          >
            {part}
          </a>
        ) : (
          part
        ),
      )}
    </div>
  );
}

function Meta({ post }: { post: PostItem }) {
  const date = formatDate(post.createdAt);
  return (
    <p className="flex flex-wrap gap-x-3 text-sm text-slate-300">
      <span className="font-medium text-cyan-200">{post.category}</span>
      {date && <span>{date}</span>}
    </p>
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

export default function BeritaPage() {
  const { user, isSignedIn } = useUser();
  const isAdmin = Boolean(
    user?.emailAddresses.some(
      (item) =>
        item.emailAddress.trim().toLowerCase() === ADMIN_EMAIL &&
        item.verification?.status === "verified",
    ),
  );

  const [posts, setPosts] = useState<PostItem[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(ALL);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [notice, setNotice] = useState<Notice | null>(null);

  const [openId, setOpenId] = useState<number | null>(null);
  const openedHere = useRef(false);
  const [shared, setShared] = useState<number | null>(null);

  const [draft, setDraft] = useState<Draft | null>(null);
  const [original, setOriginal] = useState<Draft | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const busy = saving || uploading;

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const res = await fetch("/api/posts", { cache: "no-store" });
      if (!res.ok) throw new Error(`Berita gagal dimuat (HTTP ${res.status}).`);
      const text = await res.text();
      const data = parseJson(text);
      if (text && !data) throw new Error("Jawaban server tidak bisa dibaca.");
      setPosts(Array.isArray(data?.posts) ? data.posts : []);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Berita gagal dimuat.");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // Buka berita sesuai alamat, termasuk saat tombol kembali ditekan.
  useEffect(() => {
    const sync = () => {
      const id = readHash();
      if (id === null) openedHere.current = false;
      setOpenId(id);
    };
    sync();
    window.addEventListener("popstate", sync);
    window.addEventListener("hashchange", sync);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("hashchange", sync);
    };
  }, []);

  useEffect(() => {
    if (!notice || notice.tone === "error") return;
    const timer = setTimeout(() => setNotice(null), 7000);
    return () => clearTimeout(timer);
  }, [notice]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (posts ?? []).filter(
      (post) =>
        (category === ALL || post.category === category) &&
        (!q ||
          [post.title, post.content, post.authorName].some((text) =>
            (text ?? "").toLowerCase().includes(q),
          )),
    );
  }, [posts, query, category]);

  const filtering = category !== ALL || Boolean(query.trim());
  const lead = filtering ? undefined : filtered[0];
  const rows = filtered.slice(lead ? 1 : 0, limit);
  const openPost = posts?.find((post) => post.id === openId);

  function openReader(e: React.MouseEvent, id: number) {
    // Biarkan Ctrl/Cmd+klik membuka tab baru.
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    window.history.pushState(null, "", postHash(id));
    openedHere.current = true;
    setOpenId(id);
  }

  function closeReader() {
    if (openedHere.current) {
      openedHere.current = false;
      window.history.back();
    } else {
      window.history.replaceState(null, "", window.location.pathname);
    }
    setOpenId(null);
  }

  async function share(post: PostItem) {
    const url = `${window.location.origin}/berita${postHash(post.id)}`;
    try {
      if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ title: post.title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setShared(post.id);
      setTimeout(() => setShared(null), 2500);
    } catch (err) {
      // Pengguna menutup menu berbagi: bukan kesalahan.
      if (err instanceof DOMException && err.name === "AbortError") return;
      window.prompt("Salin tautan berita ini:", url);
    }
  }

  function openEditor(post?: PostItem) {
    const next: Draft = {
      id: post?.id ?? null,
      title: post?.title ?? "",
      category: post?.category ?? CATEGORIES[0],
      content: post?.content ?? "",
      imageUrl: post?.imageUrl ?? "",
    };
    setDraft(next);
    setOriginal(next);
    setFormError(null);
    setNotice(null);
  }

  function closeEditor() {
    if (busy) return;
    const changed = JSON.stringify(draft) !== JSON.stringify(original);
    if (changed && !window.confirm("Tulisan belum disimpan. Tutup dan buang perubahan?"))
      return;
    setDraft(null);
  }

  const patchDraft = (patch: Partial<Draft>) =>
    setDraft((prev) => (prev ? { ...prev, ...patch } : prev));

  async function uploadImage(file: File | undefined) {
    if (!file) return;
    if (!PHOTO_TYPES.includes(file.type)) {
      setFormError("Format gambar harus JPG, PNG, atau WebP.");
      return;
    }
    if (file.size > MAX_PHOTO_MB * 1024 * 1024) {
      setFormError(
        `Ukuran gambar ${(file.size / 1024 / 1024).toFixed(1)} MB. Maksimal ${MAX_PHOTO_MB} MB.`,
      );
      return;
    }
    setUploading(true);
    setFormError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "posts");
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const result = parseJson(await res.text());
      if (!res.ok || !result?.url) {
        throw new Error(result?.error ?? `Gagal mengunggah gambar (HTTP ${res.status}).`);
      }
      patchDraft({ imageUrl: result.url });
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Kesalahan saat mengunggah gambar.",
      );
    } finally {
      setUploading(false);
    }
  }

  async function savePost(e: React.FormEvent) {
    e.preventDefault();
    if (!draft || busy || !isSignedIn) return;
    const fields = {
      title: draft.title.trim(),
      category: draft.category,
      content: draft.content.trim(),
      imageUrl: draft.imageUrl || null,
    };
    if (!fields.title || !fields.content) {
      setFormError("Judul dan isi berita tidak boleh kosong.");
      return;
    }
    const id = draft.id;
    setSaving(true);
    setFormError(null);
    try {
      const res = await fetch(id === null ? "/api/posts" : `/api/posts/${id}`, {
        method: id === null ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(fields),
      });
      const data = parseJson(await res.text());
      if (!res.ok) {
        throw new Error(
          data?.error ?? `Berita belum tersimpan (HTTP ${res.status}). Coba lagi.`,
        );
      }
      if (id !== null) {
        setPosts(
          (prev) =>
            prev?.map((p) => (p.id === id ? { ...p, ...fields, ...data?.post } : p)) ??
            prev,
        );
      } else if (data?.post) {
        setPosts((prev) => [data.post, ...(prev ?? [])]);
      } else {
        await load();
      }
      setDraft(null);
      setNotice({
        tone: "success",
        text: id === null ? "Berita diterbitkan." : "Perubahan berita tersimpan.",
      });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Kesalahan jaringan.");
    } finally {
      setSaving(false);
    }
  }

  async function deletePost(post: PostItem) {
    if (!isAdmin || deleting) return;
    if (!window.confirm(`Hapus "${post.title}"? Tindakan ini tidak bisa dibatalkan.`))
      return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/posts/${post.id}`, { method: "DELETE" });
      if (!res.ok) {
        throw new Error(
          parseJson(await res.text())?.error ??
            `Berita gagal dihapus (HTTP ${res.status}).`,
        );
      }
      setPosts((prev) => prev?.filter((p) => p.id !== post.id) ?? prev);
      setNotice({ tone: "success", text: "Berita dihapus." });
    } catch (err) {
      setNotice({
        tone: "error",
        text: err instanceof Error ? err.message : "Kesalahan jaringan.",
      });
    } finally {
      setDeleting(false);
      closeReader();
    }
  }

  const titleLink =
    "after:absolute after:inset-0 after:rounded-2xl hover:underline hover:decoration-white/50 hover:underline-offset-4 focus-visible:outline-none focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:outline-cyan-300";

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
              const current = item.href === "/berita";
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
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
          <div>
            <h1 className="text-balance text-4xl font-semibold leading-tight tracking-tight text-white sm:text-5xl">
              Berita dan pengumuman
            </h1>
            <p className="mt-3 max-w-prose text-base leading-relaxed text-slate-200">
              Kegiatan, kajian, dan informasi divisi HMS UNTAG Samarinda.
            </p>
          </div>
          {isSignedIn ? (
            <button
              type="button"
              onClick={() => openEditor()}
              className={`min-h-[48px] rounded-lg bg-white px-6 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-50 ${FOCUS_RING}`}
            >
              Tulis berita
            </button>
          ) : (
            <Link href="/dashboard" className={TEXT_BUTTON}>
              Masuk untuk menulis berita
            </Link>
          )}
        </div>

        {loadError ? (
          <div role="alert" className={`mt-10 max-w-xl p-6 ${PANEL}`}>
            <h2 className="text-lg font-semibold text-white">
              Berita belum bisa ditampilkan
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
        ) : !posts ? (
          <div role="status" className="mt-10 space-y-6">
            <span className="sr-only">Memuat berita...</span>
            <div className="h-12 rounded-lg bg-white/5 motion-safe:animate-pulse" />
            <div className="h-80 rounded-2xl bg-white/5 motion-safe:animate-pulse" />
            <div className="h-28 rounded-2xl bg-white/5 motion-safe:animate-pulse" />
          </div>
        ) : posts.length === 0 ? (
          <p className={`mt-10 p-6 text-base text-slate-200 ${PANEL}`}>
            Belum ada berita yang dipublikasikan.
          </p>
        ) : (
          <>
            <div className="mt-10 grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
              <input
                type="search"
                aria-label="Cari berita"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setLimit(PAGE_SIZE);
                }}
                placeholder="Cari judul, isi, atau penulis"
                className={INPUT}
              />
              <div
                role="group"
                aria-label="Saring menurut kategori"
                className="flex flex-wrap gap-2"
              >
                {[ALL, ...CATEGORIES].map((item) => (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={category === item}
                    onClick={() => {
                      setCategory(item);
                      setLimit(PAGE_SIZE);
                    }}
                    className={`min-h-[44px] rounded-lg border px-4 text-sm font-medium transition-colors ${
                      category === item
                        ? "border-white bg-white text-slate-950"
                        : "border-white/20 text-slate-200 hover:bg-white/10 hover:text-white"
                    } ${FOCUS_RING}`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
            <p
              role="status"
              className={filtering ? "mt-5 text-sm text-slate-300" : "sr-only"}
            >
              {filtered.length} berita ditemukan
            </p>

            {lead && (
              <article
                className={`relative mt-6 grid overflow-hidden transition-colors hover:border-white/40 ${PANEL} ${
                  lead.imageUrl ? "lg:grid-cols-[1.25fr_1fr]" : ""
                }`}
              >
                {lead.imageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={lead.imageUrl}
                    alt=""
                    className="aspect-[16/10] h-full w-full bg-black/30 object-cover"
                  />
                )}
                <div className="flex min-w-0 flex-col p-6 sm:p-8">
                  <Meta post={lead} />
                  <h2 className="mt-3 text-balance break-words text-2xl font-semibold leading-tight text-white sm:text-4xl">
                    <a
                      href={postHash(lead.id)}
                      onClick={(e) => openReader(e, lead.id)}
                      className={titleLink}
                    >
                      {lead.title}
                    </a>
                  </h2>
                  <p className="mt-4 line-clamp-4 max-w-prose break-words text-base leading-relaxed text-slate-200">
                    {lead.excerpt || lead.content}
                  </p>
                  <p className="mt-auto pt-6 text-sm text-slate-300">
                    Oleh {lead.authorName}
                  </p>
                </div>
              </article>
            )}

            {filtered.length === 0 ? (
              <div className={`mt-6 p-6 ${PANEL}`}>
                <p className="text-base text-slate-200">Tidak ada berita yang cocok.</p>
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setCategory(ALL);
                  }}
                  className={`mt-2 ${TEXT_BUTTON}`}
                >
                  Tampilkan semua berita
                </button>
              </div>
            ) : (
              rows.length > 0 && (
                <ul className="mt-8 border-t border-white/20">
                  {rows.map((post) => (
                    <li
                      key={post.id}
                      className="relative flex gap-5 border-b border-white/20 py-6 sm:gap-8"
                    >
                      <div className="min-w-0 flex-1">
                        <Meta post={post} />
                        <h2 className="mt-2 text-balance break-words text-lg font-semibold leading-snug text-white sm:text-xl">
                          <a
                            href={postHash(post.id)}
                            onClick={(e) => openReader(e, post.id)}
                            className={titleLink}
                          >
                            {post.title}
                          </a>
                        </h2>
                        <p className="mt-2 line-clamp-2 max-w-prose break-words text-base leading-relaxed text-slate-300">
                          {post.excerpt || post.content}
                        </p>
                        <p className="mt-3 text-sm text-slate-300">
                          Oleh {post.authorName}
                        </p>
                      </div>
                      {post.imageUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={post.imageUrl}
                          alt=""
                          loading="lazy"
                          className="h-24 w-24 shrink-0 rounded-xl bg-black/30 object-cover sm:h-36 sm:w-56"
                        />
                      )}
                    </li>
                  ))}
                </ul>
              )
            )}

            {filtered.length > limit && (
              <button
                type="button"
                onClick={() => setLimit((n) => n + PAGE_SIZE)}
                className={`mt-8 ${SECONDARY_BUTTON}`}
              >
                Tampilkan {Math.min(PAGE_SIZE, filtered.length - limit)} berita lagi
              </button>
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

      {posts && openId !== null && (
        <Modal labelledBy="baca-judul" onClose={closeReader} className="max-w-3xl">
          <div className="sticky top-0 z-10 flex items-center justify-end gap-2 border-b border-white/15 bg-[#0f212c] px-4 py-2 sm:px-6">
            {openPost && (
              <button
                type="button"
                onClick={() => void share(openPost)}
                className={`mr-auto min-h-[44px] rounded-lg px-3 text-sm font-medium text-slate-100 hover:bg-white/10 ${FOCUS_RING}`}
              >
                <span aria-live="polite">
                  {shared === openPost.id ? "Tautan tersalin" : "Bagikan"}
                </span>
              </button>
            )}
            {openPost && isAdmin && (
              <>
                <button
                  type="button"
                  onClick={() => openEditor(openPost)}
                  className={`min-h-[44px] rounded-lg px-3 text-sm font-medium text-slate-100 hover:bg-white/10 ${FOCUS_RING}`}
                >
                  Ubah
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => void deletePost(openPost)}
                  className={`min-h-[44px] rounded-lg px-3 text-sm font-medium text-rose-200 hover:bg-rose-400/15 disabled:opacity-60 ${FOCUS_RING}`}
                >
                  {deleting ? "Menghapus..." : "Hapus"}
                </button>
              </>
            )}
            <button type="button" onClick={closeReader} className={SECONDARY_BUTTON}>
              Tutup
            </button>
          </div>
          {openPost ? (
            <article className="px-5 pb-10 pt-6 sm:px-10 sm:pt-8">
              <Meta post={openPost} />
              <h2
                id="baca-judul"
                className="mt-3 text-balance break-words text-3xl font-semibold leading-tight text-white sm:text-4xl"
              >
                {openPost.title}
              </h2>
              <p className="mt-3 text-sm text-slate-300">Oleh {openPost.authorName}</p>
              {openPost.imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={openPost.imageUrl}
                  alt={`Sampul berita: ${openPost.title}`}
                  className="mt-6 max-h-[70vh] w-full rounded-xl bg-black/30 object-contain"
                />
              )}
              <div className="mt-6 max-w-prose">
                <RichText text={openPost.content} />
              </div>
            </article>
          ) : (
            <div className="px-5 py-10 sm:px-10">
              <h2 id="baca-judul" className="text-xl font-semibold text-white">
                Berita tidak ditemukan
              </h2>
              <p className="mt-2 text-base text-slate-300">
                Berita ini mungkin sudah dihapus atau tautannya salah.
              </p>
            </div>
          )}
        </Modal>
      )}

      {isSignedIn && draft && (
        <Modal labelledBy="tulis-judul" onClose={closeEditor} className="max-w-2xl">
          <form onSubmit={savePost} className="space-y-5 p-5 sm:p-6">
            <h2 id="tulis-judul" className="text-xl font-semibold text-white">
              {draft.id === null ? "Tulis berita" : "Ubah berita"}
            </h2>
            <div className="grid gap-5 sm:grid-cols-[1fr_180px]">
              <div>
                <label htmlFor="draft-title" className={LABEL}>
                  Judul
                </label>
                <input
                  id="draft-title"
                  required
                  autoComplete="off"
                  value={draft.title}
                  onChange={(e) => patchDraft({ title: e.target.value })}
                  className={INPUT}
                />
              </div>
              <div>
                <label htmlFor="draft-category" className={LABEL}>
                  Kategori
                </label>
                <select
                  id="draft-category"
                  value={draft.category}
                  onChange={(e) => patchDraft({ category: e.target.value })}
                  className={`${INPUT} [&>option]:bg-[#0f212c]`}
                >
                  {[...new Set([...CATEGORIES, draft.category])].map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="draft-content" className={LABEL}>
                Isi berita
              </label>
              <textarea
                id="draft-content"
                required
                rows={9}
                value={draft.content}
                onChange={(e) => patchDraft({ content: e.target.value })}
                className={`${INPUT} h-auto py-3 leading-relaxed`}
              />
            </div>
            <div>
              <p className={LABEL}>Gambar sampul (opsional)</p>
              {draft.imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={draft.imageUrl}
                  alt="Pratinjau sampul"
                  className="mb-3 max-h-56 w-full rounded-xl bg-black/30 object-contain"
                />
              )}
              <div className="flex flex-wrap items-center gap-3">
                <label
                  className={`relative inline-flex min-h-[44px] items-center rounded-lg border border-white/25 bg-white/5 px-4 text-sm font-medium text-white focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-cyan-300 ${
                    busy
                      ? "cursor-not-allowed opacity-60"
                      : "cursor-pointer hover:bg-white/15"
                  }`}
                >
                  {uploading
                    ? "Mengunggah..."
                    : draft.imageUrl
                      ? "Ganti gambar"
                      : "Unggah gambar"}
                  <input
                    id="draft-image"
                    type="file"
                    accept={PHOTO_TYPES.join(",")}
                    disabled={busy}
                    onChange={(e) => {
                      void uploadImage(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                    className="sr-only"
                  />
                </label>
                {draft.imageUrl && !busy && (
                  <button
                    type="button"
                    onClick={() => patchDraft({ imageUrl: "" })}
                    className={`min-h-[44px] rounded-lg px-3 text-sm font-medium text-slate-200 hover:bg-white/10 ${FOCUS_RING}`}
                  >
                    Hapus gambar
                  </button>
                )}
                <span className="text-sm text-slate-300">
                  JPG, PNG, atau WebP, maksimal {MAX_PHOTO_MB} MB.
                </span>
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
                disabled={busy}
                onClick={closeEditor}
                className={SECONDARY_BUTTON}
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={busy}
                className={`min-h-[44px] rounded-lg bg-white px-6 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-50 disabled:cursor-not-allowed disabled:opacity-60 ${FOCUS_RING}`}
              >
                {saving ? "Menyimpan..." : draft.id === null ? "Terbitkan" : "Simpan"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
