"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useAuth, UserButton, useUser } from "@clerk/nextjs";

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

const ADMIN_EMAIL = "hmsuntag@gmail.com";
const CATEGORIES = ["Semua", "Pengumuman", "Kegiatan", "Akademik", "Divisi"];

export default function BeritaPage() {
  const { isSignedIn } = useAuth();
  const { user } = useUser();

  const userEmails = [
    user?.primaryEmailAddress?.emailAddress,
    ...(user?.emailAddresses?.map((e) => e.emailAddress) ?? []),
  ]
    .filter((v): v is string => Boolean(v))
    .map((v) => v.trim().toLowerCase());
  const isAdmin = Boolean(isSignedIn && userEmails.includes(ADMIN_EMAIL));
  const canAddPost = Boolean(isSignedIn);

  const [posts, setPosts] = useState<PostItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Semua");

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Pengumuman");
  const [content, setContent] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editCategory, setEditCategory] = useState("Pengumuman");
  const [editContent, setEditContent] = useState("");
  const [editImageUrl, setEditImageUrl] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);

  async function loadPosts() {
    setLoading(true);
    try {
      const res = await fetch("/api/posts", { cache: "no-store" });
      const raw = await res.text();
      if (res.ok && raw) {
        const data = JSON.parse(raw);
        setPosts(Array.isArray(data.posts) ? data.posts : []);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPosts();
  }, []);

  const filteredPosts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return posts.filter((post) => {
      const matchCat =
        selectedCategory === "Semua" || post.category === selectedCategory;
      const matchQuery =
        !q ||
        post.title.toLowerCase().includes(q) ||
        post.content.toLowerCase().includes(q) ||
        post.authorName.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [posts, query, selectedCategory]);

  async function uploadPostImage(
    file: File,
    onSuccess: (url: string) => void
  ) {
    setUploadingImage(true);
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "posts");

      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const raw = await res.text();
      const data = raw ? JSON.parse(raw) : {};
      if (!res.ok || !data.url) {
        setFeedback(data.error ?? `Gagal upload gambar (HTTP ${res.status}).`);
      } else {
        onSuccess(data.url);
        setFeedback("Gambar sampul terunggah ke R2.");
      }
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Kesalahan upload.");
    } finally {
      setUploadingImage(false);
    }
  }

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    if (!canAddPost) {
      setFeedback("Masuk terlebih dahulu untuk menambahkan berita.");
      return;
    }

    setSubmitting(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          category,
          content,
          imageUrl: imageUrl || null,
        }),
      });

      const raw = await res.text();
      let data: { error?: string; post?: PostItem } = {};
      if (raw) {
        try {
          data = JSON.parse(raw);
        } catch {
          data = { error: raw };
        }
      }

      if (!res.ok) {
        setFeedback(data.error ?? `Gagal terbit (HTTP ${res.status}).`);
      } else {
        setTitle("");
        setContent("");
        setImageUrl("");
        setFeedback("Berita berhasil dipublikasikan ke database.");
        if (data.post) {
          setPosts((prev) => [data.post!, ...prev]);
        } else {
          await loadPosts();
        }
      }
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Kesalahan jaringan.");
    } finally {
      setSubmitting(false);
    }
  }

  function startEdit(post: PostItem) {
    if (!isAdmin) return;
    setEditingId(post.id);
    setEditTitle(post.title);
    setEditCategory(post.category);
    setEditContent(post.content);
    setEditImageUrl(post.imageUrl ?? "");
    setFeedback(null);
  }

  async function handleUpdate(id: number) {
    if (!isAdmin) return;
    setBusyId(id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/posts/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editTitle,
          category: editCategory,
          content: editContent,
          imageUrl: editImageUrl ? editImageUrl : null,
        }),
      });
      const raw = await res.text();
      const data = raw ? JSON.parse(raw) : {};
      if (!res.ok) {
        setFeedback(data.error ?? `Gagal mengubah berita (HTTP ${res.status}).`);
      } else {
        setPosts((prev) =>
          prev.map((p) => (p.id === id ? { ...p, ...data.post } : p))
        );
        setEditingId(null);
        setFeedback("Berita berhasil diperbarui.");
      }
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Kesalahan jaringan.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(id: number) {
    if (!isAdmin) return;
    setBusyId(id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/posts/${id}`, { method: "DELETE" });
      const raw = await res.text();
      const data = raw ? JSON.parse(raw) : {};
      if (!res.ok) {
        setFeedback(data.error ?? `Gagal menghapus berita (HTTP ${res.status}).`);
      } else {
        setPosts((prev) => prev.filter((p) => p.id !== id));
        setFeedback("Berita berhasil dihapus.");
      }
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Kesalahan jaringan.");
    } finally {
      setBusyId(null);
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

      <div className="relative mx-auto max-w-4xl space-y-6">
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
                Berita Organisasi HMS
              </h1>
              <p className="text-xs text-slate-400 sm:text-sm">
                Publikasi kegiatan, kajian, dan informasi divisi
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
          className="hms-fade-up flex flex-col gap-3 rounded-3xl border border-white/10 bg-slate-900/60 p-4 shadow-xl shadow-black/25 backdrop-blur-xl sm:flex-row sm:items-center"
          style={{ animationDelay: "90ms" }}
        >
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari judul, isi, atau penulis berita..."
            className="flex-1 rounded-2xl border border-white/10 bg-slate-950/75 px-4 py-2.5 text-sm text-white placeholder:text-slate-500 outline-none transition focus:border-cyan-400/70 focus:ring-4 focus:ring-cyan-500/15"
          />
          <div className="flex flex-wrap gap-1.5 rounded-2xl border border-white/10 bg-slate-950/65 p-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  selectedCategory === cat
                    ? "bg-gradient-to-r from-cyan-500 to-indigo-500 text-slate-950 shadow-md shadow-cyan-500/20"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </section>

        {canAddPost ? (
          <form
            onSubmit={handlePublish}
            className="hms-fade-up relative overflow-hidden space-y-4 rounded-3xl border border-white/10 bg-slate-900/65 p-6 shadow-2xl shadow-black/35 backdrop-blur-xl"
            style={{ animationDelay: "150ms" }}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/50 to-transparent"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-cyan-300">
                  {isAdmin ? `Mode Admin · ${ADMIN_EMAIL}` : "Akses Anggota / User"}
                </p>
                <h2 className="text-base font-semibold text-white">Tambah Berita Baru</h2>
              </div>
              {!isAdmin && (
                <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] text-slate-300">
                  Edit & hapus khusus {ADMIN_EMAIL}
                </span>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <input
                required
                placeholder="Judul berita..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="sm:col-span-2 rounded-2xl border border-white/10 bg-slate-950/75 px-4 py-2.5 text-sm text-white placeholder:text-slate-500 outline-none transition focus:border-cyan-400/70 focus:ring-4 focus:ring-cyan-500/15"
              />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="rounded-2xl border border-white/10 bg-slate-950/75 px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-cyan-400/70 focus:ring-4 focus:ring-cyan-500/15"
              >
                <option value="Pengumuman">Pengumuman</option>
                <option value="Kegiatan">Kegiatan</option>
                <option value="Akademik">Akademik</option>
                <option value="Divisi">Divisi</option>
              </select>
            </div>

            <textarea
              required
              rows={4}
              placeholder="Tulis isi berita organisasi..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full rounded-2xl border border-white/10 bg-slate-950/75 px-4 py-2.5 text-sm text-white placeholder:text-slate-500 outline-none transition focus:border-cyan-400/70 focus:ring-4 focus:ring-cyan-500/15"
            />

            <div className="flex flex-wrap items-center gap-3">
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={uploadingImage}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) uploadPostImage(file, (url) => setImageUrl(url));
                  e.target.value = "";
                }}
                className="text-xs text-slate-300 file:mr-3 file:cursor-pointer file:rounded-xl file:border file:border-cyan-400/30 file:bg-cyan-500/15 file:px-3.5 file:py-1.5 file:text-xs file:font-medium file:text-cyan-100 hover:file:bg-cyan-500/25 transition"
              />
              {imageUrl && (
                <button
                  type="button"
                  onClick={() => setImageUrl("")}
                  className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-1 text-xs text-rose-200 transition hover:bg-rose-500/20"
                >
                  Hapus gambar
                </button>
              )}
            </div>

            {imageUrl && (
              <img
                src={imageUrl}
                alt="Preview sampul"
                className="max-h-56 w-full rounded-2xl border border-white/10 object-cover"
              />
            )}

            {feedback && (
              <p className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-200">
                {feedback}
              </p>
            )}

            <button
              disabled={submitting || uploadingImage}
              type="submit"
              className="rounded-2xl bg-gradient-to-r from-cyan-500 via-sky-500 to-indigo-500 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-110 active:scale-[0.99] disabled:opacity-50"
            >
              {submitting ? "Mempublikasikan..." : "Publikasikan Berita"}
            </button>
          </form>
        ) : (
          <div className="hms-fade-up flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-white/10 bg-slate-900/55 px-5 py-4 text-sm text-slate-300 backdrop-blur-xl">
            <span>Masuk ke Portal Anggota untuk menambahkan berita organisasi.</span>
            <Link
              href="/dashboard"
              className="rounded-xl border border-cyan-400/35 bg-cyan-500/15 px-3.5 py-1.5 text-xs font-semibold text-cyan-100 transition hover:bg-cyan-500/25"
            >
              Masuk Sekarang
            </Link>
          </div>
        )}

        {feedback && !canAddPost && (
          <p className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-200">
            {feedback}
          </p>
        )}

        {loading ? (
          <div className="rounded-3xl border border-white/10 bg-slate-900/55 p-6 backdrop-blur-xl">
            <div className="flex items-center gap-3">
              <span className="h-2.5 w-2.5 animate-ping rounded-full bg-cyan-400" />
              <p className="text-sm text-slate-300">Memuat berita...</p>
            </div>
          </div>
        ) : filteredPosts.length === 0 ? (
          <div className="rounded-3xl border border-white/10 bg-slate-900/55 p-6 text-sm text-slate-400 backdrop-blur-xl">
            Belum ada berita yang cocok.
          </div>
        ) : (
          <div className="space-y-4">
            {filteredPosts.map((post, idx) => (
              <article
                key={post.id}
                style={{ animationDelay: `${180 + idx * 70}ms` }}
                className="hms-fade-up group relative space-y-3.5 overflow-hidden rounded-3xl border border-white/10 bg-slate-900/65 p-6 shadow-2xl shadow-black/30 backdrop-blur-xl transition duration-300 hover:-translate-y-0.5 hover:border-cyan-400/35"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/0 to-transparent transition duration-300 group-hover:via-cyan-400/60"
                />
                <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                  <span className="rounded-lg border border-cyan-400/25 bg-cyan-500/10 px-2.5 py-0.5 font-medium text-cyan-200">
                    {post.category}
                  </span>
                  <span>Oleh {post.authorName}</span>
                </div>

                {editingId === post.id && isAdmin ? (
                  <div className="space-y-3">
                    <div className="grid gap-2 sm:grid-cols-3">
                      <input
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="sm:col-span-2 rounded-2xl border border-white/10 bg-slate-950/80 px-4 py-2 text-sm text-white outline-none focus:border-cyan-400/70"
                      />
                      <select
                        value={editCategory}
                        onChange={(e) => setEditCategory(e.target.value)}
                        className="rounded-2xl border border-white/10 bg-slate-950/80 px-3.5 py-2 text-sm text-white outline-none focus:border-cyan-400/70"
                      >
                        <option value="Pengumuman">Pengumuman</option>
                        <option value="Kegiatan">Kegiatan</option>
                        <option value="Akademik">Akademik</option>
                        <option value="Divisi">Divisi</option>
                      </select>
                    </div>
                    <textarea
                      rows={4}
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      className="w-full rounded-2xl border border-white/10 bg-slate-950/80 px-4 py-2 text-sm text-white outline-none focus:border-cyan-400/70"
                    />
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      disabled={uploadingImage}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) uploadPostImage(file, (url) => setEditImageUrl(url));
                        e.target.value = "";
                      }}
                      className="text-xs text-slate-300 file:mr-3 file:cursor-pointer file:rounded-xl file:border file:border-cyan-400/30 file:bg-cyan-500/15 file:px-3.5 file:py-1.5 file:text-xs file:font-medium file:text-cyan-100"
                    />
                    <div className="flex gap-2">
                      <button
                        disabled={busyId === post.id || uploadingImage}
                        onClick={() => handleUpdate(post.id)}
                        className="rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 transition hover:brightness-110 disabled:opacity-50"
                      >
                        Simpan Perubahan
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded-xl border border-white/10 bg-white/5 px-3.5 py-1.5 text-xs text-slate-200 transition hover:bg-white/15"
                      >
                        Batal
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {post.imageUrl && (
                      <img
                        src={post.imageUrl}
                        alt={post.title}
                        className="max-h-72 w-full rounded-2xl border border-white/10 object-cover"
                      />
                    )}
                    <h2 className="text-lg font-semibold text-white">{post.title}</h2>
                    <p className="whitespace-pre-line text-sm leading-relaxed text-slate-300">
                      {post.content}
                    </p>
                    {isAdmin && (
                      <div className="flex gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => startEdit(post)}
                          className="rounded-xl border border-cyan-400/35 bg-cyan-500/15 px-3.5 py-1.5 text-xs font-semibold text-cyan-100 transition hover:bg-cyan-500/25"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={busyId === post.id}
                          onClick={() => handleDelete(post.id)}
                          className="rounded-xl border border-rose-400/35 bg-rose-500/15 px-3.5 py-1.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/25 disabled:opacity-50"
                        >
                          Hapus
                        </button>
                      </div>
                    )}
                  </>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}