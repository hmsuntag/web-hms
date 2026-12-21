import Link from "next/link";

export default function HomePage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <section className="relative overflow-hidden rounded-3xl border border-slate-400/15 bg-[#0b111e]/80 p-7 sm:p-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 h-72 w-72 rounded-full bg-sky-500/10 blur-3xl"
        />

        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/25 bg-sky-500/10 px-3.5 py-1 text-xs font-medium text-sky-200">
            <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
            Universitas 17 Agustus 1945 Samarinda
          </div>

          <h1 className="mt-6 text-3xl font-semibold tracking-tight text-white sm:text-5xl sm:leading-[1.12]">
            Ruang informasi, publikasi kegiatan, dan struktur organisasi HMS.
          </h1>

          <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-300/90 sm:text-lg">
            Akses terbuka untuk mahasiswa, dosen, dan mitra guna memantau agenda
            kajian, pengumuman resmi, serta pembagian bidang kepengurusan.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/berita"
              className="rounded-xl bg-white px-5 py-2.5 text-sm font-medium text-slate-950 transition-transform hover:-translate-y-0.5 active:translate-y-0"
            >
              Baca Berita Terbaru
            </Link>
            <Link
              href="/struktur"
              className="rounded-xl border border-slate-400/20 bg-slate-900/70 px-5 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:border-slate-300/35 hover:bg-slate-800/80"
            >
              Lihat Struktur Organisasi
            </Link>
          </div>
        </div>

        <div className="relative z-10 mt-10 grid grid-cols-1 gap-3 border-t border-slate-400/15 pt-6 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-400/10 bg-[#070c16]/70 px-4 py-3.5">
            <div className="text-[11px] tracking-widest text-slate-400 uppercase">
              Domisili
            </div>
            <div className="mt-1 text-sm font-medium text-slate-100">
              Samarinda · Kaltim
            </div>
          </div>
          <div className="rounded-2xl border border-slate-400/10 bg-[#070c16]/70 px-4 py-3.5">
            <div className="text-[11px] tracking-widest text-slate-400 uppercase">
              Keanggotaan
            </div>
            <div className="mt-1 text-sm font-medium text-slate-100">
              Verifikasi OTP & R2
            </div>
          </div>
          <div className="rounded-2xl border border-slate-400/10 bg-[#070c16]/70 px-4 py-3.5">
            <div className="text-[11px] tracking-widest text-slate-400 uppercase">
              Publikasi
            </div>
            <div className="mt-1 text-sm font-medium text-slate-100">
              Warta & Bidang Kerja
            </div>
          </div>
        </div>
      </section>

      <section className="mt-12">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold tracking-tight text-white">
            Berita & Pengumuman
          </h2>
          <Link
            href="/berita"
            className="text-sm font-medium text-sky-400 transition-colors hover:text-sky-300"
          >
            Lihat semua
          </Link>
        </div>

        <div className="rounded-2xl border border-slate-400/15 bg-[#0b111e]/75 p-6 text-sm text-slate-400">
          Belum ada berita yang dipublikasikan.
        </div>
      </section>
    </main>
  );
}
