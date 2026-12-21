import Link from "next/link";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { posts } from "@/db/schema";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let latestPosts: {
    id: number;
    title: string;
    category: string;
    excerpt: string;
    authorName: string;
  }[] = [];

  try {
    latestPosts = await db
      .select({
        id: posts.id,
        title: posts.title,
        category: posts.category,
        excerpt: posts.excerpt,
        authorName: posts.authorName,
      })
      .from(posts)
      .orderBy(desc(posts.createdAt))
      .limit(3);
  } catch {
    latestPosts = [];
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800/80 bg-slate-950/90 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-blue-400 font-semibold">
              Portal Resmi
            </p>
            <Link href="/" className="text-lg font-bold tracking-tight">
              Himpunan Mahasiswa Sipil
            </Link>
          </div>
          <nav className="flex items-center gap-5 text-sm">
            <Link href="/berita" className="text-slate-300 hover:text-white">
              Berita
            </Link>
            <Link href="/struktur" className="text-slate-300 hover:text-white">
              Struktur
            </Link>
            <Link
              href="/dashboard"
              className="rounded-lg bg-blue-600 hover:bg-blue-500 px-3.5 py-2 font-medium text-white"
            >
              Portal Anggota
            </Link>
          </nav>
        </div>
      </header>

      <section className="max-w-5xl mx-auto px-6 py-14 space-y-6">
        <div className="max-w-2xl space-y-4">
          <span className="inline-block text-xs px-3 py-1 rounded-full bg-blue-500/15 text-blue-300 border border-blue-500/30">
            Universitas 17 Agustus 1945 Samarinda
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold leading-tight">
            Ruang informasi, publikasi kegiatan, dan struktur organisasi HMS.
          </h1>
          <p className="text-slate-300 text-base leading-relaxed">
            Akses terbuka untuk mahasiswa, dosen, dan mitra guna memantau agenda
            kajian, pengumuman resmi, serta pembagian bidang kepengurusan.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/berita"
              className="rounded-lg bg-slate-100 text-slate-950 hover:bg-white px-4 py-2.5 text-sm font-semibold"
            >
              Baca Berita Terbaru
            </Link>
            <Link
              href="/struktur"
              className="rounded-lg border border-slate-700 hover:border-slate-500 px-4 py-2.5 text-sm font-medium text-slate-200"
            >
              Lihat Struktur Organisasi
            </Link>
          </div>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-6 pb-16 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">Berita & Pengumuman</h2>
          <Link href="/berita" className="text-sm text-blue-400 hover:underline">
            Lihat semua
          </Link>
        </div>

        {latestPosts.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-6 text-sm text-slate-400">
            Belum ada berita yang dipublikasikan.
          </div>
        ) : (
          <div className="grid md:grid-cols-3 gap-4">
            {latestPosts.map((post) => (
              <article
                key={post.id}
                className="rounded-xl border border-slate-800 bg-slate-900 p-5 flex flex-col justify-between space-y-3"
              >
                <div className="space-y-2">
                  <span className="inline-block text-xs px-2 py-0.5 rounded bg-slate-800 text-blue-300">
                    {post.category}
                  </span>
                  <h3 className="font-semibold text-base leading-snug">
                    {post.title}
                  </h3>
                  <p className="text-sm text-slate-300 line-clamp-3">
                    {post.excerpt}
                  </p>
                </div>
                <p className="text-xs text-slate-400">Oleh {post.authorName}</p>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
