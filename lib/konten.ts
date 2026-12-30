// Tipe dan aturan isian, dipakai bersama oleh halaman dan API.

export const JENIS_KONTEN = ["galeri", "materi", "jadwal"] as const;
export type JenisKonten = (typeof JENIS_KONTEN)[number];

export const JENIS_MATERI = ["Modul", "Format laporan", "Contoh tugas"] as const;
export const HARI = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"] as const;
export const SEMESTER = [1, 2, 3, 4, 5, 6, 7, 8] as const;
export const MAKS_FOTO = 30;

export type Foto = { url: string; keterangan: string };
export type Galeri = { judul: string; tanggal: string; deskripsi: string; foto: Foto[] };
export type Materi = {
  judul: string;
  jenis: (typeof JENIS_MATERI)[number];
  mataKuliah: string;
  semester: number;
  url: string;
  keterangan: string;
};
export type Jadwal = {
  mataKuliah: string;
  kode: string;
  sks: number;
  semester: number;
  kelas: string;
  hari: (typeof HARI)[number];
  mulai: string;
  selesai: string;
  ruang: string;
  dosen: string;
};
export type IsiKonten = { galeri: Galeri; materi: Materi; jadwal: Jadwal };
export type Item<T> = T & { id: number };

export function isJenis(value: unknown): value is JenisKonten {
  return JENIS_KONTEN.includes(value as JenisKonten);
}

class IsianSalah extends Error {}

function teks(value: unknown, label: string, max: number, wajib = true) {
  const hasil = typeof value === "string" ? value.trim() : "";
  if (wajib && !hasil) throw new IsianSalah(`${label} wajib diisi.`);
  if (hasil.length > max) throw new IsianSalah(`${label} maksimal ${max} karakter.`);
  return hasil;
}
function angka(value: unknown, label: string, min: number, max: number) {
  const hasil = Number(value);
  if (!Number.isInteger(hasil) || hasil < min || hasil > max)
    throw new IsianSalah(`${label} harus antara ${min} dan ${max}.`);
  return hasil;
}
function pilihan<T extends string>(value: unknown, label: string, daftar: readonly T[]) {
  if (!daftar.includes(value as T)) throw new IsianSalah(`${label} tidak dikenal.`);
  return value as T;
}
function jam(value: unknown, label: string) {
  const hasil = String(value ?? "");
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(hasil))
    throw new IsianSalah(`${label} harus berformat jam, misalnya 08:00.`);
  return hasil;
}
function tautan(value: unknown, label: string, bolehRelatif: boolean) {
  const hasil = teks(value, label, 2000);
  if (bolehRelatif && /^\/(?!\/)/.test(hasil)) return hasil;
  if (!/^https:\/\/[^\s]+$/.test(hasil))
    throw new IsianSalah(`${label} harus diawali https://`);
  return hasil;
}

const PEMERIKSA: {
  [J in JenisKonten]: (raw: Record<string, unknown>) => IsiKonten[J];
} = {
  galeri: (raw) => {
    const tanggal = String(raw.tanggal ?? "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal) || Number.isNaN(Date.parse(tanggal)))
      throw new IsianSalah("Tanggal kegiatan wajib diisi.");
    const foto = Array.isArray(raw.foto) ? raw.foto : [];
    if (foto.length < 1 || foto.length > MAKS_FOTO)
      throw new IsianSalah(`Unggah 1 sampai ${MAKS_FOTO} foto.`);
    return {
      judul: teks(raw.judul, "Nama kegiatan", 150),
      tanggal,
      deskripsi: teks(raw.deskripsi, "Deskripsi", 1000, false),
      foto: foto.map((item) => ({
        url: tautan(item?.url, "Alamat foto", true),
        keterangan: teks(item?.keterangan, "Keterangan foto", 200, false),
      })),
    };
  },
  materi: (raw) => ({
    judul: teks(raw.judul, "Judul", 150),
    jenis: pilihan(raw.jenis, "Jenis materi", JENIS_MATERI),
    mataKuliah: teks(raw.mataKuliah, "Mata kuliah", 100),
    semester: angka(raw.semester, "Semester", 1, 8),
    url: tautan(raw.url, "Tautan file", false),
    keterangan: teks(raw.keterangan, "Keterangan", 500, false),
  }),
  jadwal: (raw) => {
    const mulai = jam(raw.mulai, "Jam mulai");
    const selesai = jam(raw.selesai, "Jam selesai");
    if (selesai <= mulai) throw new IsianSalah("Jam selesai harus setelah jam mulai.");
    return {
      mataKuliah: teks(raw.mataKuliah, "Mata kuliah", 100),
      kode: teks(raw.kode, "Kode", 20, false),
      sks: angka(raw.sks, "Bobot SKS", 1, 6),
      semester: angka(raw.semester, "Semester", 1, 8),
      kelas: teks(raw.kelas, "Kelas", 20, false),
      hari: pilihan(raw.hari, "Hari", HARI),
      mulai,
      selesai,
      ruang: teks(raw.ruang, "Ruang", 50, false),
      dosen: teks(raw.dosen, "Dosen", 150, false),
    };
  },
};

export function periksaKonten<J extends JenisKonten>(
  jenis: J,
  raw: unknown,
): { data: IsiKonten[J]; error?: undefined } | { data?: undefined; error: string } {
  if (!raw || typeof raw !== "object") return { error: "Isian tidak terbaca." };
  try {
    return { data: PEMERIKSA[jenis](raw as Record<string, unknown>) };
  } catch (error) {
    if (error instanceof IsianSalah) return { error: error.message };
    throw error;
  }
}
