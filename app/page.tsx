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
    <main className="relative min-h-screen overflow-hidden bg-[#060913] text-slate-100">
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
          animation: hmsFadeUp 0.7s cubic-bezier(0.22, 1, 0.36, 1) both;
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

      {/* Sticky glass header */}
      <header className="sticky top-0 z-20 border-b border-white/10 bg-[#060913]/75 backdrop-blur-xl">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/60 to-transparent"
        />
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="space-y-0.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-cyan-300/90">
              Portal Resmi
            </p>
            <Link
              href="/"
              className="bg-gradient-to-r from-white via-slate-100 to-cyan-200 bg-clip-text text-lg font-bold tracking-tight text-transparent transition hover:opacity-90"
            >
              Himpunan Mahasiswa Sipil
            </Link>
          </div>
          <nav className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-white/10 bg-slate-900/65 p-1 text-sm">
            <Link
              href="/berita"
              className="rounded-xl px-3.5 py-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              Berita
            </Link>
            <Link
              href="/struktur"
              className="rounded-xl px-3.5 py-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              Struktur
            </Link>
            <Link
              href="/dashboard"
              className="rounded-xl bg-gradient-to-r from-cyan-500 via-sky-500 to-indigo-500 px-3.5 py-1.5 font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-110 active:scale-[0.98]"
            >
              Portal Anggota
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero section */}
      <section className="relative mx-auto max-w-5xl px-6 py-14 sm:py-16">
        <div className="hms-fade-up relative overflow-hidden rounded-3xl border border-white/10 bg-slate-900/55 p-7 shadow-2xl shadow-black/40 backdrop-blur-xl sm:p-10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-indigo-500/15 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/50 to-transparent"
          />

          <div className="relative max-w-2xl space-y-5">
            <span className="inline-flex items-center gap-2 rounded-full border border-cyan-400/25 bg-cyan-500/10 px-3.5 py-1 text-xs font-medium text-cyan-200">
              <span className="hms-pulse-dot h-1.5 w-1.5 rounded-full bg-cyan-400" />
              Universitas 17 Agustus 1945 Samarinda
            </span>
            <h1 className="bg-gradient-to-r from-white via-slate-100 to-cyan-200 bg-clip-text text-3xl font-bold leading-tight tracking-tight text-transparent sm:text-4xl">
              Ruang informasi, publikasi kegiatan, dan struktur organisasi HMS.
            </h1>
            <p className="text-base leading-relaxed text-slate-300">
              Akses terbuka untuk mahasiswa, dosen, dan mitra guna memantau agenda
              kajian, pengumuman resmi, serta pembagian bidang kepengurusan.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/berita"
                className="rounded-xl bg-gradient-to-r from-cyan-500 via-sky-500 to-indigo-500 px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-110 active:scale-[0.98]"
              >
                Baca Berita Terbaru
              </Link>
              <Link
                href="/struktur"
                className="rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:border-cyan-400/40 hover:bg-white/10 hover:text-white"
              >
                Lihat Struktur Organisasi
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Latest posts */}
      <section className="relative mx-auto max-w-5xl space-y-5 px-6 pb-20">
        <div
          className="hms-fade-up flex items-center justify-between"
          style={{ animationDelay: "120ms" }}
        >
          <h2 className="text-xl font-semibold tracking-tight text-white">
            Berita & Pengumuman
          </h2>
          <Link
            href="/berita"
            className="group inline-flex items-center gap-1 text-sm font-medium text-cyan-300 transition hover:text-cyan-200"
          >
            Lihat semua
            <span className="transition-transform duration-200 group-hover:translate-x-0.5">
              →
            </span>
          </Link>
        </div>

        {latestPosts.length === 0 ? (
          <div
            className="hms-fade-up rounded-3xl border border-white/10 bg-slate-900/55 p-6 text-sm text-slate-400 backdrop-blur-xl"
            style={{ animationDelay: "180ms" }}
          >
            Belum ada berita yang dipublikasikan.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            {latestPosts.map((post, idx) => (
              <article
                key={post.id}
                style={{ animationDelay: `${180 + idx * 90}ms` }}
                className="hms-fade-up group relative flex flex-col justify-between space-y-4 overflow-hidden rounded-3xl border border-white/10 bg-slate-900/60 p-5 shadow-xl shadow-black/25 backdrop-blur-xl transition duration-300 hover:-translate-y-1 hover:border-cyan-400/35 hover:shadow-cyan-950/30"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/0 to-transparent transition duration-300 group-hover:via-cyan-400/60"
                />
                <div className="space-y-2.5">
                  <span className="inline-block rounded-lg border border-cyan-400/20 bg-cyan-500/10 px-2.5 py-0.5 text-xs font-medium text-cyan-200">
                    {post.category}
                  </span>
                  <h3 className="text-base font-semibold leading-snug text-white transition group-hover:text-cyan-100">
                    {post.title}
                  </h3>
                  <p className="line-clamp-3 text-sm leading-relaxed text-slate-300">
                    {post.excerpt}
                  </p>
                </div>
                <p className="border-t border-white/10 pt-3 text-xs text-slate-400">
                  Oleh {post.authorName}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}