// Rumus kalkulator teknik, terpisah dari tampilan supaya mudah diperiksa.

/** Balok sederhana (sendi-rol) dengan beban merata penuh q dan beban terpusat P di jarak a. */
export function hitungBalok({
  L,
  q,
  P,
  a,
  b,
  h,
  E,
}: Record<"L" | "q" | "P" | "a" | "b" | "h" | "E", number>) {
  const RB = (q * L) / 2 + (P * a) / L;
  const RA = q * L + P - RB;
  const geser = (x: number) => RA - q * x - (x > a ? P : 0);
  const momen = (x: number) => RA * x - (q * x * x) / 2 - (x > a ? P * (x - a) : 0);

  // Momen terbesar ada di bawah P atau di titik geser nol.
  const calon = [a];
  if (q > 0) calon.push(RA / q, (RA - P) / q);
  const xM = calon
    .filter((x) => x >= 0 && x <= L)
    .reduce((best, x) => (momen(x) > momen(best) ? x : best), a);

  // Lendutan dalam mm: N, mm, MPa.
  const I = (b * h ** 3) / 12;
  const Lm = L * 1000;
  const am = a * 1000;
  const bm = Lm - am;
  const lendutan = (x: number) => {
    const merata = (q * x * (Lm ** 3 - 2 * Lm * x * x + x ** 3)) / (24 * E * I);
    const y = x <= am ? x : Lm - x;
    const sisi = x <= am ? bm : am;
    const pusat =
      (P * 1000 * sisi * y * (Lm * Lm - sisi * sisi - y * y)) / (6 * Lm * E * I);
    return merata + pusat;
  };
  let delta = 0;
  for (let i = 0; i <= 1000; i++) delta = Math.max(delta, lendutan((Lm * i) / 1000));

  return {
    RA,
    RB,
    Vmaks: Math.max(Math.abs(RA), Math.abs(RB)),
    Mmaks: momen(xM),
    xM,
    delta,
    geser,
    momen,
  };
}

/** Kebutuhan per 1 m3 beton, SNI 7394:2008 pasal 6.5 sampai 6.10 (slump 12 +- 2 cm). */
export const CAMPURAN = [
  { mutu: "f'c 14,5 MPa (K-175)", semen: 326, pasir: 760, kerikil: 1029, air: 215 },
  { mutu: "f'c 16,9 MPa (K-200)", semen: 352, pasir: 731, kerikil: 1031, air: 215 },
  { mutu: "f'c 19,3 MPa (K-225)", semen: 371, pasir: 698, kerikil: 1047, air: 215 },
  { mutu: "f'c 21,7 MPa (K-250)", semen: 384, pasir: 692, kerikil: 1039, air: 215 },
  { mutu: "f'c 24,0 MPa (K-275)", semen: 406, pasir: 684, kerikil: 1026, air: 215 },
  { mutu: "f'c 26,4 MPa (K-300)", semen: 413, pasir: 681, kerikil: 1021, air: 215 },
];

export function hitungBeton(
  volume: number,
  cadangan: number,
  campuran: (typeof CAMPURAN)[number],
) {
  const total = volume * (1 + cadangan / 100);
  return {
    total,
    semen: total * campuran.semen,
    pasir: total * campuran.pasir,
    kerikil: total * campuran.kerikil,
    air: total * campuran.air,
    // Bobot isi menurut SNI 7394:2008: pasir 1.400 kg/m3, kerikil 1.350 kg/m3.
    pasirM3: (total * campuran.pasir) / 1400,
    kerikilM3: (total * campuran.kerikil) / 1350,
  };
}

/** Tulangan: berat jenis baja 7.850 kg/m3, batang standar 12 m. */
export function hitungTulangan(diameter: number, jumlah: number, panjang: number) {
  const luasSatu = (Math.PI * diameter ** 2) / 4;
  const beratPerMeter = (luasSatu / 1e6) * 7850;
  return {
    luas: luasSatu * jumlah,
    beratPerMeter,
    berat: beratPerMeter * panjang * jumlah,
    batang: panjang <= 12 ? Math.ceil(jumlah / Math.floor(12 / panjang + 1e-9)) : null,
  };
}

/** Saluran trapesium terbuka, rumus Manning (satuan SI). */
export function hitungSaluran(b: number, y: number, m: number, n: number, S: number) {
  const A = (b + m * y) * y;
  const P = b + 2 * y * Math.sqrt(1 + m * m);
  const R = A / P;
  const V = (1 / n) * R ** (2 / 3) * Math.sqrt(S);
  const T = b + 2 * m * y;
  return { A, P, R, V, Q: A * V, Fr: V / Math.sqrt((9.81 * A) / T) };
}

/** Faktor ke satuan dasar tiap kelompok (N, Pa, N.m, m). */
export const SATUAN: Record<string, Record<string, number>> = {
  Gaya: { kN: 1000, N: 1, kgf: 9.80665, "ton-force": 9806.65, lbf: 4.4482216 },
  Tegangan: {
    MPa: 1e6,
    kPa: 1000,
    "kgf/cm²": 98066.5,
    "N/mm²": 1e6,
    "ton-force/m²": 9806.65,
    psi: 6894.757,
  },
  Momen: { "kN.m": 1000, "N.mm": 0.001, "kgf.m": 9.80665, "ton-force.m": 9806.65 },
  Panjang: { m: 1, cm: 0.01, mm: 0.001, inci: 0.0254, kaki: 0.3048 },
};
