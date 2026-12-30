"use client";

import { useState } from "react";
import { MAIN, PageHead, SiteFrame } from "@/components/Site";
import { chip, INPUT, LABEL, PANEL } from "@/components/gaya";
import {
  CAMPURAN,
  hitungBalok,
  hitungBeton,
  hitungSaluran,
  hitungTulangan,
  SATUAN,
} from "@/lib/hitung";

/** Menerima koma atau titik sebagai desimal. NaN bila bukan angka. */
const baca = (text: string) =>
  /^\s*-?\d*[.,]?\d+\s*$/.test(text) ? Number(text.trim().replace(",", ".")) : NaN;

const tulis = (value: number, digit = 2) =>
  value.toLocaleString("id-ID", { maximumFractionDigits: digit });

function Kolom({
  label,
  unit,
  value,
  onChange,
  min = 0,
  bolehNol = false,
  max,
}: {
  label: string;
  unit?: string;
  value: string;
  onChange: (value: string) => void;
  min?: number;
  bolehNol?: boolean;
  max?: number;
}) {
  const n = baca(value);
  const salah = !(bolehNol ? n >= min : n > min) || (max !== undefined && n > max);
  return (
    <label className="block min-w-0">
      <span className={LABEL}>
        {label}
        {unit && <span className="font-normal text-slate-300"> ({unit})</span>}
      </span>
      <input
        inputMode="decimal"
        autoComplete="off"
        value={value}
        aria-invalid={salah}
        onChange={(e) => onChange(e.target.value)}
        className={`${INPUT} tabular-nums aria-[invalid=true]:border-rose-400`}
      />
    </label>
  );
}

function Hasil({
  items,
}: {
  items: { label: string; value: string; utama?: boolean }[];
}) {
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3">
      {items.map((item) => (
        <div key={item.label} className="min-w-0">
          <dt className="text-sm text-slate-300">{item.label}</dt>
          <dd
            className={`mt-0.5 break-words font-semibold tabular-nums text-white ${
              item.utama ? "text-2xl" : "text-lg"
            }`}
          >
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Tata({
  isian,
  hasil,
  salah,
  catatan,
}: {
  isian: React.ReactNode;
  hasil: React.ReactNode;
  salah: string | null;
  catatan: string;
}) {
  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)] lg:items-start">
      <section aria-label="Isian" className={`p-5 sm:p-6 ${PANEL}`}>
        {isian}
      </section>
      <section aria-label="Hasil" className={`min-w-0 p-5 sm:p-6 ${PANEL}`}>
        {salah ? (
          <p role="status" className="text-base text-amber-200">
            {salah}
          </p>
        ) : (
          hasil
        )}
        <p className="mt-6 max-w-prose border-t border-white/15 pt-4 text-sm leading-relaxed text-slate-300">
          {catatan}
        </p>
      </section>
    </div>
  );
}

const ANGKA_SALAH = "Lengkapi semua kolom dengan angka yang benar untuk melihat hasil.";

/** Diagram geser atau momen. Momen positif digambar ke bawah, sesuai sisi tarik. */
function Diagram({
  judul,
  f,
  L,
  a,
  arah,
  warna,
}: {
  judul: string;
  f: (x: number) => number;
  L: number;
  a: number;
  arah: 1 | -1;
  warna: string;
}) {
  const xs = [...Array.from({ length: 121 }, (_, i) => (L * i) / 120), a, a + L * 1e-6]
    .filter((x) => x <= L)
    .sort((p, q) => p - q);
  const max = Math.max(...xs.map((x) => Math.abs(f(x))), 1e-9);
  const titik = xs.map((x) => `${20 + (x / L) * 560},${60 + ((arah * f(x)) / max) * 48}`);
  return (
    <figure>
      <figcaption className="text-sm font-medium text-slate-200">{judul}</figcaption>
      <svg viewBox="0 0 600 120" className="mt-1 block w-full" aria-hidden="true">
        <polygon
          points={`20,60 ${titik.join(" ")} 580,60`}
          fill={warna}
          fillOpacity="0.25"
        />
        <polyline points={titik.join(" ")} fill="none" stroke={warna} strokeWidth="2.5" />
        <line x1="20" x2="580" y1="60" y2="60" stroke="#e2e8f0" strokeWidth="2" />
      </svg>
    </figure>
  );
}

function Balok() {
  const [v, setV] = useState({
    L: "6",
    q: "10",
    P: "20",
    a: "3",
    b: "300",
    h: "500",
    E: "23500",
  });
  const set = (key: keyof typeof v) => (value: string) => setV({ ...v, [key]: value });
  const n = {
    L: baca(v.L),
    q: baca(v.q),
    P: baca(v.P),
    a: baca(v.a),
    b: baca(v.b),
    h: baca(v.h),
    E: baca(v.E),
  };
  const sah =
    n.L > 0 && n.q >= 0 && n.P >= 0 && n.a >= 0 && n.b > 0 && n.h > 0 && n.E > 0;
  const salah = !sah
    ? ANGKA_SALAH
    : n.a > n.L
      ? "Jarak beban terpusat tidak boleh melebihi bentang."
      : null;
  const r = salah ? null : hitungBalok(n);
  return (
    <Tata
      salah={salah}
      isian={
        <div className="grid grid-cols-2 gap-4">
          <Kolom label="Bentang L" unit="m" value={v.L} onChange={set("L")} />
          <Kolom
            label="Beban merata q"
            unit="kN/m"
            value={v.q}
            onChange={set("q")}
            bolehNol
          />
          <Kolom
            label="Beban terpusat P"
            unit="kN"
            value={v.P}
            onChange={set("P")}
            bolehNol
          />
          <Kolom
            label="Jarak P dari kiri"
            unit="m"
            value={v.a}
            onChange={set("a")}
            bolehNol
            max={n.L}
          />
          <Kolom label="Lebar b" unit="mm" value={v.b} onChange={set("b")} />
          <Kolom label="Tinggi h" unit="mm" value={v.h} onChange={set("h")} />
          <div className="col-span-2">
            <Kolom
              label="Modulus elastisitas E"
              unit="MPa"
              value={v.E}
              onChange={set("E")}
            />
          </div>
        </div>
      }
      hasil={
        r && (
          <>
            <Hasil
              items={[
                { label: "Momen maksimum", value: `${tulis(r.Mmaks)} kN.m`, utama: true },
                { label: "Geser maksimum", value: `${tulis(r.Vmaks)} kN`, utama: true },
                {
                  label: "Lendutan maksimum",
                  value: `${tulis(r.delta)} mm`,
                  utama: true,
                },
                { label: "Reaksi kiri", value: `${tulis(r.RA)} kN` },
                { label: "Reaksi kanan", value: `${tulis(r.RB)} kN` },
                { label: "Letak momen maksimum", value: `${tulis(r.xM)} m dari kiri` },
              ]}
            />
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <Diagram
                judul="Diagram geser"
                f={r.geser}
                L={n.L}
                a={n.a}
                arah={-1}
                warna="#67e8f9"
              />
              <Diagram
                judul="Diagram momen"
                f={r.momen}
                L={n.L}
                a={n.a}
                arah={1}
                warna="#fbbf24"
              />
            </div>
          </>
        )
      }
      catatan="Balok sederhana dengan tumpuan sendi dan rol. Berat sendiri balok tidak dihitung otomatis, jadi masukkan ke q bila perlu. Lendutan memakai penampang persegi utuh (elastis, tanpa retak dan rangkak). E beton normal menurut rumus 4.700√f'c, misalnya 23.500 MPa untuk f'c 25 MPa."
    />
  );
}

function Beton() {
  const [v, setV] = useState({ p: "4", l: "3", t: "0,12", jumlah: "1", cadangan: "5" });
  const [mutu, setMutu] = useState(2);
  const [zak, setZak] = useState(50);
  const set = (key: keyof typeof v) => (value: string) => setV({ ...v, [key]: value });
  const volume = baca(v.p) * baca(v.l) * baca(v.t) * baca(v.jumlah);
  const cadangan = baca(v.cadangan);
  const sah =
    [v.p, v.l, v.t, v.jumlah].every((x) => baca(x) > 0) &&
    cadangan >= 0 &&
    cadangan <= 100;
  const r = hitungBeton(volume, cadangan, CAMPURAN[mutu]);
  return (
    <Tata
      salah={sah ? null : ANGKA_SALAH}
      isian={
        <div className="grid grid-cols-2 gap-4">
          <Kolom label="Panjang" unit="m" value={v.p} onChange={set("p")} />
          <Kolom label="Lebar" unit="m" value={v.l} onChange={set("l")} />
          <Kolom label="Tebal atau tinggi" unit="m" value={v.t} onChange={set("t")} />
          <Kolom label="Jumlah elemen" value={v.jumlah} onChange={set("jumlah")} />
          <label className="col-span-2 block">
            <span className={LABEL}>Mutu beton</span>
            <select
              value={mutu}
              onChange={(e) => setMutu(Number(e.target.value))}
              className={INPUT}
            >
              {CAMPURAN.map((item, i) => (
                <option key={item.mutu} value={i}>
                  {item.mutu}
                </option>
              ))}
            </select>
          </label>
          <Kolom
            label="Cadangan"
            unit="%"
            value={v.cadangan}
            onChange={set("cadangan")}
            bolehNol
            max={100}
          />
          <label className="block">
            <span className={LABEL}>Isi zak semen</span>
            <select
              value={zak}
              onChange={(e) => setZak(Number(e.target.value))}
              className={INPUT}
            >
              <option value={50}>50 kg</option>
              <option value={40}>40 kg</option>
            </select>
          </label>
        </div>
      }
      hasil={
        <Hasil
          items={[
            {
              label: "Volume dengan cadangan",
              value: `${tulis(r.total, 3)} m³`,
              utama: true,
            },
            {
              label: "Semen",
              value: `${tulis(Math.ceil(r.semen / zak - 1e-9), 0)} zak`,
              utama: true,
            },
            { label: "Berat semen", value: `${tulis(r.semen, 1)} kg`, utama: true },
            {
              label: "Pasir beton",
              value: `${tulis(r.pasir, 0)} kg (${tulis(r.pasirM3)} m³)`,
            },
            {
              label: "Kerikil",
              value: `${tulis(r.kerikil, 0)} kg (${tulis(r.kerikilM3)} m³)`,
            },
            { label: "Air", value: `${tulis(r.air, 0)} liter` },
          ]}
        />
      }
      catatan="Komposisi per m³ mengikuti SNI 7394:2008 (slump 12 ± 2 cm, kerikil maksimum 30 mm), dengan bobot isi pasir 1.400 kg/m³ dan kerikil 1.350 kg/m³. Angka ini untuk estimasi bahan. Beton struktur tetap memerlukan rancangan campuran dan uji tekan."
    />
  );
}

function Tulangan() {
  const [diameter, setDiameter] = useState(16);
  const [v, setV] = useState({ jumlah: "8", panjang: "6" });
  const jumlah = baca(v.jumlah);
  const panjang = baca(v.panjang);
  const sah = Number.isInteger(jumlah) && jumlah > 0 && panjang > 0;
  const r = hitungTulangan(diameter, sah ? jumlah : 1, sah ? panjang : 1);
  return (
    <Tata
      salah={
        sah ? null : "Isi jumlah batang dengan bilangan bulat dan panjang lebih dari 0."
      }
      isian={
        <div className="space-y-4">
          <label className="block">
            <span className={LABEL}>Diameter</span>
            <select
              value={diameter}
              onChange={(e) => setDiameter(Number(e.target.value))}
              className={INPUT}
            >
              {[6, 8, 10, 12, 13, 16, 19, 22, 25, 29, 32, 36].map((d) => (
                <option key={d} value={d}>
                  {d} mm
                </option>
              ))}
            </select>
          </label>
          <Kolom
            label="Jumlah potongan"
            value={v.jumlah}
            onChange={(jumlah) => setV({ ...v, jumlah })}
          />
          <Kolom
            label="Panjang tiap potongan"
            unit="m"
            value={v.panjang}
            onChange={(panjang) => setV({ ...v, panjang })}
          />
        </div>
      }
      hasil={
        <Hasil
          items={[
            { label: "Luas tulangan As", value: `${tulis(r.luas, 1)} mm²`, utama: true },
            { label: "Berat total", value: `${tulis(r.berat)} kg`, utama: true },
            {
              label: "Batang 12 m",
              value:
                r.batang === null ? "Perlu sambungan" : `${tulis(r.batang, 0)} batang`,
              utama: true,
            },
            { label: "Berat per meter", value: `${tulis(r.beratPerMeter, 3)} kg/m` },
          ]}
        />
      }
      catatan="Berat jenis baja 7.850 kg/m³. Jumlah batang dihitung dari potongan sama panjang tanpa sambungan, belum termasuk kait, panjang lewatan, dan sisa potongan yang rusak."
    />
  );
}

function Saluran() {
  const [v, setV] = useState({ b: "1", y: "0,8", m: "1", n: "0,013", S: "0,001" });
  const set = (key: keyof typeof v) => (value: string) => setV({ ...v, [key]: value });
  const [b, y, m, n, S] = [v.b, v.y, v.m, v.n, v.S].map(baca);
  const sah = b > 0 && y > 0 && m >= 0 && n > 0 && S > 0;
  const r = hitungSaluran(b, y, m, n, S);
  return (
    <Tata
      salah={sah ? null : ANGKA_SALAH}
      isian={
        <div className="grid grid-cols-2 gap-4">
          <Kolom label="Lebar dasar b" unit="m" value={v.b} onChange={set("b")} />
          <Kolom label="Tinggi air y" unit="m" value={v.y} onChange={set("y")} />
          <Kolom
            label="Kemiringan talud m"
            unit="H:V"
            value={v.m}
            onChange={set("m")}
            bolehNol
          />
          <Kolom label="Manning n" value={v.n} onChange={set("n")} />
          <div className="col-span-2">
            <Kolom
              label="Kemiringan dasar S"
              unit="m/m"
              value={v.S}
              onChange={set("S")}
            />
          </div>
        </div>
      }
      hasil={
        <Hasil
          items={[
            { label: "Debit Q", value: `${tulis(r.Q, 3)} m³/s`, utama: true },
            { label: "Kecepatan V", value: `${tulis(r.V)} m/s`, utama: true },
            {
              label: "Bilangan Froude",
              value: `${tulis(r.Fr)} (${Math.abs(r.Fr - 1) < 0.005 ? "kritis" : r.Fr < 1 ? "subkritis" : "superkritis"})`,
              utama: true,
            },
            { label: "Luas basah A", value: `${tulis(r.A, 3)} m²` },
            { label: "Keliling basah P", value: `${tulis(r.P, 3)} m` },
            { label: "Jari-jari hidrolis R", value: `${tulis(r.R, 3)} m` },
          ]}
        />
      }
      catatan="Rumus Manning untuk aliran seragam pada saluran trapesium. Isi m = 0 untuk saluran persegi. Nilai n sekitar 0,013 untuk beton halus dan 0,025 untuk saluran tanah; sesuaikan dengan kondisi lapangan."
    />
  );
}

function Konversi() {
  const [kelompok, setKelompok] = useState("Tegangan");
  const [dari, setDari] = useState("kgf/cm²");
  const [nilai, setNilai] = useState("250");
  const satuan = SATUAN[kelompok];
  const n = baca(nilai);
  return (
    <Tata
      salah={Number.isNaN(n) ? ANGKA_SALAH : null}
      isian={
        <div className="space-y-4">
          <label className="block">
            <span className={LABEL}>Besaran</span>
            <select
              value={kelompok}
              onChange={(e) => {
                setKelompok(e.target.value);
                setDari(Object.keys(SATUAN[e.target.value])[0]);
              }}
              className={INPUT}
            >
              {Object.keys(SATUAN).map((nama) => (
                <option key={nama}>{nama}</option>
              ))}
            </select>
          </label>
          <Kolom label="Nilai" value={nilai} onChange={setNilai} min={-Infinity} />
          <label className="block">
            <span className={LABEL}>Satuan asal</span>
            <select
              value={dari}
              onChange={(e) => setDari(e.target.value)}
              className={INPUT}
            >
              {Object.keys(satuan).map((nama) => (
                <option key={nama}>{nama}</option>
              ))}
            </select>
          </label>
        </div>
      }
      hasil={
        <Hasil
          items={Object.entries(satuan)
            .filter(([nama]) => nama !== dari)
            .map(([nama, faktor]) => ({
              label: nama,
              value: ((n * satuan[dari]) / faktor).toLocaleString("id-ID", {
                maximumSignificantDigits: 6,
              }),
              utama: true,
            }))}
        />
      }
      catatan="1 kgf = 9,80665 N. Mutu K tidak sama dengan f'c hasil konversi satuan, karena K memakai benda uji kubus dan f'c memakai silinder."
    />
  );
}

const ALAT = [
  { nama: "Balok", Isi: Balok },
  { nama: "Campuran beton", Isi: Beton },
  { nama: "Tulangan", Isi: Tulangan },
  { nama: "Saluran", Isi: Saluran },
  { nama: "Konversi satuan", Isi: Konversi },
];

export default function KalkulatorPage() {
  const [aktif, setAktif] = useState(0);
  return (
    <SiteFrame>
      <main className={MAIN}>
        <PageHead
          title="Kalkulator teknik"
          text="Hitungan cepat untuk tugas dan praktikum. Desimal boleh memakai koma atau titik, tanpa pemisah ribuan."
        />
        <div
          role="group"
          aria-label="Pilih kalkulator"
          className="mt-10 flex flex-wrap gap-2"
        >
          {ALAT.map((alat, i) => (
            <button
              key={alat.nama}
              type="button"
              aria-pressed={aktif === i}
              onClick={() => setAktif(i)}
              className={chip(aktif === i)}
            >
              {alat.nama}
            </button>
          ))}
        </div>
        {/* Semua tetap terpasang agar isian tidak hilang saat berpindah alat. */}
        {ALAT.map(({ nama, Isi }, i) => (
          <div key={nama} hidden={aktif !== i}>
            <h2 className="sr-only">{nama}</h2>
            <Isi />
          </div>
        ))}
        <p className="mt-8 max-w-prose text-sm leading-relaxed text-slate-300">
          Alat bantu belajar. Hasilnya bukan pengganti perencanaan struktur oleh tenaga
          ahli.
        </p>
      </main>
    </SiteFrame>
  );
}
