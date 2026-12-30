import Link from "next/link";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { posts } from "@/db/schema";
import { TrussBridge } from "@/components/TrussBridge";
import { SiteFrame } from "@/components/Site";

export const dynamic = "force-dynamic";

const EXPLORE = [
  {
    href: "/materi",
    title: "Bank materi",
    text: "Modul, format laporan, dan contoh tugas.",
  },
  {
    href: "/jadwal",
    title: "Jadwal kuliah",
    text: "Jadwal, bobot SKS, dan cek bentrok.",
  },
  {
    href: "/kalkulator",
    title: "Kalkulator teknik",
    text: "Balok, beton, tulangan, saluran, dan konversi.",
  },
  {
    href: "/galeri",
    title: "Galeri kegiatan",
    text: "Dokumentasi foto kegiatan himpunan.",
  },
  {
    href: "/struktur",
    title: "Struktur organisasi",
    text: "Pembagian bidang dan susunan kepengurusan.",
  },
  {
    href: "/anggota",
    title: "Daftar anggota",
    text: "Anggota aktif dan alumni himpunan.",
  },
];

const FOCUS_RING =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300";

const PANEL =
  "rounded-2xl border border-white/15 bg-white/[0.06] shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_24px_60px_-24px_rgba(0,0,0,0.7)] backdrop-blur-xl";

const PRIMARY_BUTTON = `inline-flex min-h-[48px] items-center justify-center rounded-lg bg-white px-6 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-50 ${FOCUS_RING}`;

const SECONDARY_BUTTON = `inline-flex min-h-[48px] items-center justify-center rounded-lg border border-white/25 bg-white/5 px-6 text-sm font-medium text-white transition-colors hover:bg-white/15 ${FOCUS_RING}`;

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Makassar",
});

function formatDate(value: unknown) {
  if (value == null) return null;
  const date = new Date(value as string | number | Date);
  return Number.isNaN(date.getTime()) ? null : dateFormat.format(date);
}

async function getLatestPosts() {
  try {
    return await db
      .select({
        id: posts.id,
        title: posts.title,
        category: posts.category,
        excerpt: posts.excerpt,
        authorName: posts.authorName,
        createdAt: posts.createdAt,
      })
      .from(posts)
      .orderBy(desc(posts.createdAt))
      .limit(3);
  } catch (error) {
    console.error("Gagal memuat berita beranda:", error);
    return null;
  }
}

export default async function HomePage() {
  const latestPosts = await getLatestPosts();

  return (
    <SiteFrame>
      <main className="mx-auto max-w-6xl px-4 sm:px-6">
        <section className="pb-16 pt-12 sm:pb-24 sm:pt-16">
          <div className="grid items-end gap-x-12 gap-y-6 lg:grid-cols-[1.5fr_1fr]">
            <h1 className="text-balance text-4xl font-semibold leading-[1.08] tracking-tight text-white sm:text-6xl">
              Himpunan Mahasiswa Sipil UNTAG Samarinda
            </h1>
            <div>
              <p className="text-base leading-relaxed text-slate-200">
                Ruang informasi, publikasi kegiatan, dan struktur organisasi HMS. Terbuka
                untuk mahasiswa, dosen, dan mitra.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href="/berita" className={PRIMARY_BUTTON}>
                  Baca Berita
                </Link>
                <Link href="/struktur" className={SECONDARY_BUTTON}>
                  Lihat Struktur
                </Link>
              </div>
            </div>
          </div>
          <div className="mt-10 sm:mt-12">
            <TrussBridge />
          </div>
        </section>

        <section aria-labelledby="berita-judul" className="pb-16 sm:pb-24">
          <div className="flex items-center justify-between gap-4">
            <h2
              id="berita-judul"
              className="text-2xl font-semibold tracking-tight text-white sm:text-3xl"
            >
              Berita dan pengumuman
            </h2>
            <Link
              href="/berita"
              className={`inline-flex min-h-[44px] shrink-0 items-center rounded text-sm font-medium text-white underline decoration-white/40 underline-offset-4 hover:decoration-white ${FOCUS_RING}`}
            >
              Lihat semua
            </Link>
          </div>

          {!latestPosts || latestPosts.length === 0 ? (
            <p className={`mt-6 p-6 text-base text-slate-200 ${PANEL}`}>
              {latestPosts
                ? "Belum ada berita yang dipublikasikan."
                : "Berita sedang tidak bisa dimuat. Coba buka lagi beberapa saat lagi."}
            </p>
          ) : (
            <div
              className={`mt-6 grid gap-6 ${latestPosts.length > 1 ? "lg:grid-cols-[1.4fr_1fr]" : ""}`}
            >
              {latestPosts.map((post, index) => {
                const lead = index === 0;
                const date = formatDate(post.createdAt);
                return (
                  <article
                    key={post.id}
                    className={`relative flex min-w-0 flex-col p-6 transition-colors hover:border-white/40 hover:bg-white/[0.1] ${PANEL} ${
                      lead
                        ? `sm:p-8 ${latestPosts.length > 2 ? "lg:row-span-2" : ""}`
                        : ""
                    }`}
                  >
                    <p className="text-sm text-slate-300">
                      <span className="font-medium text-cyan-200">{post.category}</span>
                      {date && <span className="ml-3">{date}</span>}
                    </p>
                    <h3
                      className={`mt-3 text-balance break-words font-semibold leading-snug text-white ${
                        lead ? "text-2xl sm:text-3xl" : "text-lg"
                      }`}
                    >
                      <Link
                        href={`/berita#berita-${post.id}`}
                        className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:outline-cyan-300"
                      >
                        {post.title}
                      </Link>
                    </h3>
                    <p
                      className={`mt-3 break-words leading-relaxed text-slate-200 ${
                        lead
                          ? "line-clamp-5 max-w-prose text-base"
                          : "line-clamp-2 text-sm"
                      }`}
                    >
                      {post.excerpt}
                    </p>
                    <p className="mt-auto pt-5 text-sm text-slate-300">
                      Oleh {post.authorName}
                    </p>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section aria-labelledby="jelajah-judul" className="pb-16 sm:pb-24">
          <h2
            id="jelajah-judul"
            className="text-2xl font-semibold tracking-tight text-white sm:text-3xl"
          >
            Jelajahi HMS
          </h2>
          <ul className="mt-6 border-t border-white/20">
            {EXPLORE.map((item) => (
              <li key={item.href} className="border-b border-white/20">
                <Link
                  href={item.href}
                  className={`group grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-1 py-5 sm:grid-cols-[1fr_1.4fr_auto] ${FOCUS_RING}`}
                >
                  <span className="text-lg font-semibold text-white">{item.title}</span>
                  <span className="col-start-1 text-base text-slate-300 sm:col-start-2">
                    {item.text}
                  </span>
                  <svg
                    aria-hidden="true"
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="col-start-2 row-span-2 row-start-1 text-slate-300 transition-transform group-hover:text-white motion-safe:group-hover:translate-x-1 sm:col-start-3 sm:row-span-1"
                  >
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </SiteFrame>
  );
}
