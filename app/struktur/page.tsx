import Link from "next/link";

const DIVISIONS = [
  {
    name: "Badan Pengurus Harian (BPH)",
    focus: "Koordinasi umum, kesekretariatan, keuangan, dan arah gerak himpunan.",
  },
  {
    name: "PSDM",
    focus: "Kaderisasi, database anggota, pengembangan soft skill, dan pendampingan mahasiswa.",
  },
  {
    name: "Minat & Bakat",
    focus: "Olahraga, seni, e-sports, dan penguatan solidaritas lintas angkatan.",
  },
  {
    name: "Akademik & Riset",
    focus: "Studi kasus teknik sipil, asistensi software/survei, dan kompetisi ilmiah.",
  },
  {
    name: "Humas & Media",
    focus: "Publikasi berita, kemitraan eksternal, dokumentasi, dan kanal informasi resmi.",
  },
];

export default function StrukturPage() {
  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h1 className="text-2xl font-semibold">Struktur Organisasi HMS</h1>
            <p className="text-sm text-slate-400">Direktori bidang dan fungsi kepengurusan</p>
          </div>
          <nav className="flex items-center gap-4 text-sm">
            <Link href="/" className="text-slate-300 hover:text-white">Beranda</Link>
            <Link href="/berita" className="text-slate-300 hover:text-white">Berita</Link>
            <Link
              href="/dashboard"
              className="rounded-lg bg-blue-600 hover:bg-blue-500 px-3 py-1.5 font-medium text-white"
            >
              Portal Anggota
            </Link>
          </nav>
        </header>

        <div className="grid sm:grid-cols-2 gap-4">
          {DIVISIONS.map((div) => (
            <section key={div.name} className="bg-slate-900 p-5 rounded-xl border border-slate-800 space-y-2">
              <h2 className="text-base font-semibold text-blue-400">{div.name}</h2>
              <p className="text-sm text-slate-300">{div.focus}</p>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
