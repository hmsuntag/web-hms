"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { href: "/", label: "Beranda" },
  { href: "/berita", label: "Berita" },
  { href: "/struktur", label: "Struktur" },
];

export function NavbarHMS() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-slate-400/15 bg-[#060911]/75 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="group flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-sky-400/30 bg-sky-500/10 text-xs font-semibold tracking-wider text-sky-300 transition-colors group-hover:border-sky-400/60 group-hover:bg-sky-500/15">
            HMS
          </div>
          <div className="leading-tight">
            <div className="text-[10px] font-medium tracking-[0.2em] text-slate-400 uppercase">
              Portal Resmi
            </div>
            <div className="text-sm font-semibold text-slate-100">
              Himpunan Mahasiswa Sipil
            </div>
          </div>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          {navItems.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-lg px-3 py-1.5 text-sm transition-colors ${
                  active
                    ? "bg-slate-800/80 text-white"
                    : "text-slate-300 hover:bg-slate-800/40 hover:text-white"
                }`}
              >
                {item.label}
              </Link>
            );
          })}

          <Link
            href="/dashboard"
            className="ml-1 inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-sm font-medium text-white shadow-[0_0_0_1px_rgba(147,197,253,0.25)] transition-all hover:bg-blue-500 active:scale-[0.98]"
          >
            Portal Anggota
          </Link>
        </nav>
      </div>
    </header>
  );
}
