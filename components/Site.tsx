"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserButton, useUser } from "@clerk/nextjs";
import { FOCUS_RING, SECONDARY_BUTTON } from "@/components/gaya";

// Menu seluruh situs. Tambah atau hapus halaman cukup di sini.
const NAV_LINKS = [
  { href: "/anggota", label: "Anggota" },
  { href: "/struktur", label: "Struktur" },
  { href: "/berita", label: "Berita" },
  { href: "/galeri", label: "Galeri" },
  { href: "/materi", label: "Materi" },
  { href: "/jadwal", label: "Jadwal" },
  { href: "/kalkulator", label: "Kalkulator" },
];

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

function Header() {
  const pathname = usePathname();
  const { isSignedIn } = useUser();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);

  return (
    <header className="sticky top-0 z-20 border-b border-white/15 bg-[#0a1a22]/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 px-4 sm:px-6">
        <Link
          href="/"
          className={`mr-auto flex h-16 items-center rounded text-base font-semibold text-white lg:mr-0 ${FOCUS_RING}`}
        >
          HMS UNTAG Samarinda
        </Link>
        <nav
          id="menu-utama"
          aria-label="Navigasi utama"
          className={`order-last -mx-3 w-full pb-3 lg:order-none lg:mx-0 lg:mr-auto lg:flex lg:w-auto lg:pb-0 ${
            open ? "grid grid-cols-2" : "hidden"
          }`}
        >
          {NAV_LINKS.map((item) => {
            const current = pathname === item.href;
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
          <Link
            href="/dashboard"
            className={`flex min-h-[44px] items-center rounded-lg px-3 text-sm text-slate-200 hover:bg-white/10 sm:hidden ${FOCUS_RING}`}
          >
            {isSignedIn ? "Dashboard" : "Portal Anggota"}
          </Link>
        </nav>
        <div className="flex items-center gap-3">
          <Link href="/dashboard" className={`max-sm:hidden ${SECONDARY_BUTTON}`}>
            {isSignedIn ? "Dashboard" : "Portal Anggota"}
          </Link>
          {isSignedIn && <UserButton />}
          <button
            type="button"
            aria-expanded={open}
            aria-controls="menu-utama"
            onClick={() => setOpen((value) => !value)}
            className={`lg:hidden ${SECONDARY_BUTTON}`}
          >
            {open ? "Tutup" : "Menu"}
          </button>
        </div>
      </div>
    </header>
  );
}

/** Kerangka semua halaman: latar, menu, dan kaki halaman. */
export function SiteFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative isolate flex min-h-screen flex-col bg-[#081018] text-slate-100">
      <Backdrop />
      <a
        href="#konten"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-3 focus:text-sm focus:font-semibold focus:text-slate-950"
      >
        Langsung ke konten
      </a>
      <Header />
      <div id="konten" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </div>
      <footer className="border-t border-white/15 bg-black/20">
        <div className="mx-auto max-w-6xl px-4 py-8 text-sm text-slate-300 sm:px-6">
          <p className="font-semibold text-white">Himpunan Mahasiswa Sipil</p>
          <p className="mt-1">Universitas 17 Agustus 1945 Samarinda</p>
        </div>
      </footer>
    </div>
  );
}

export function PageHead({
  title,
  text,
  action,
}: {
  title: string;
  text: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
      <div>
        <h1 className="text-balance text-4xl font-semibold leading-tight tracking-tight text-white sm:text-5xl">
          {title}
        </h1>
        <p className="mt-3 max-w-prose text-base leading-relaxed text-slate-200">
          {text}
        </p>
      </div>
      {action}
    </div>
  );
}

export const MAIN = "mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6 sm:pb-28 sm:pt-14";
