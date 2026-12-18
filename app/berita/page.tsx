"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useAuth, UserButton } from "@clerk/nextjs";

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

const CATEGORIES = ["Semua", "Pengumuman", "Kegiatan", "Akademik", "Divisi"];

export default function BeritaPage() {
  const { isSignedIn } = useAuth();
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
      const res = await fetch("/api/posts");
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
    setEditingId(post.id);
    setEditTitle(post.title);
    setEditCategory(post.category);
    setEditContent(post.content);
    setEditImageUrl(post.imageUrl ?? "");
    setFeedback(null);
  }

  async function handleUpdate(id: number) {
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
          prev.map((p) => (p.id === id ? { ...p, ...data.post, isOwner: true } : p))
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
    <main className="min-h-screen bg-slate-950 text-slate-100 p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h1 className="text-2xl font-semibold">Berita Organisasi HMS</h1>
            <p className="text-sm text-slate-400">Publikasi kegiatan, kajian, dan informasi divisi</p>
          </div>
          <nav className="flex items-center gap-4 text-sm">
            <Link href="/" className="text-slate-300 hover:text-white">Beranda</Link>
            <Link href="/anggota" className="text-slate-300 hover:text-white">Anggota</Link>
            <Link href="/struktur" className="text-slate-300 hover:text-white">Struktur</Link>
            {isSignedIn ? (
              <>
                <Link href="/dashboard" className="text-slate-300 hover:text-white">Dashboard</Link>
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

        <section className="flex flex-col sm:flex-row gap-3">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari judul, isi, atau penulis berita..."
            className="flex-1 rounded-lg bg-slate-900 border border-slate-800 px-3 py-2 text-sm"
          />
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                  selectedCategory === cat
                    ? "bg-blue-600 border-blue-500 text-white"
                    : "bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </section>

        {isSignedIn && (
          <form onSubmit={handlePublish} className="space-y-3 bg-slate-900 p-5 rounded-xl border border-slate-800">
            <div className="grid sm:grid-cols-3 gap-3">
              <input
                required
                placeholder="Judul berita..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="sm:col-span-2 rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
              />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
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
              className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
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
                className="text-xs text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-800 file:px-3 file:py-1.5 file:text-xs file:text-slate-100"
              />
              {imageUrl && (
                <button
                  type="button"
                  onClick={() => setImageUrl("")}
                  className="text-xs text-rose-300 hover:underline"
                >
                  Hapus gambar
                </button>
              )}
            </div>
            {imageUrl && (
              <img
                src={imageUrl}
                alt="Preview sampul"
                className="w-full max-h-56 object-cover rounded-lg border border-slate-800"
              />
            )}
            {feedback && <p className="text-sm text-emerald-400">{feedback}</p>}
            <button
              disabled={submitting || uploadingImage}
              type="submit"
              className="rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 px-4 py-2 text-sm font-medium"
            >
              {submitting ? "Mempublikasikan..." : "Publikasikan Berita"}
            </button>
          </form>
        )}

        {loading ? (
          <p className="text-sm text-slate-400">Memuat berita...</p>
        ) : filteredPosts.length === 0 ? (
          <p className="text-sm text-slate-400">Belum ada berita yang cocok.</p>
        ) : (
          <div className="space-y-4">
            {filteredPosts.map((post) => (
              <article key={post.id} className="bg-slate-900 p-5 rounded-xl border border-slate-800 space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-200">{post.category}</span>
                  <span>Oleh {post.authorName}</span>
                </div>

                {editingId === post.id ? (
                  <div className="space-y-3">
                    <div className="grid sm:grid-cols-3 gap-2">
                      <input
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="sm:col-span-2 rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
                      />
                      <select
                        value={editCategory}
                        onChange={(e) => setEditCategory(e.target.value)}
                        className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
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
                      className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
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
                      className="text-xs text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-800 file:px-3 file:py-1.5 file:text-xs file:text-slate-100"
                    />
                    <div className="flex gap-2">
                      <button
                        disabled={busyId === post.id || uploadingImage}
                        onClick={() => handleUpdate(post.id)}
                        className="rounded-lg bg-emerald-600 hover:bg-emerald-500 px-3 py-1.5 text-xs font-medium"
                      >
                        Simpan Perubahan
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded-lg bg-slate-800 hover:bg-slate-700 px-3 py-1.5 text-xs"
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
                        className="w-full max-h-72 object-cover rounded-lg border border-slate-800"
                      />
                    )}
                    <h2 className="text-lg font-semibold">{post.title}</h2>
                    <p className="text-sm text-slate-300 whitespace-pre-line">{post.content}</p>
                    {isSignedIn && post.isOwner && (
                      <div className="flex gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => startEdit(post)}
                          className="rounded-lg bg-slate-800 hover:bg-slate-700 px-3 py-1.5 text-xs"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={busyId === post.id}
                          onClick={() => handleDelete(post.id)}
                          className="rounded-lg bg-rose-900/70 hover:bg-rose-800 px-3 py-1.5 text-xs text-rose-200"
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
