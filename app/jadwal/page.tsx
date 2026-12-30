"use client";

import { useEffect, useMemo, useState } from "react";
import { FormDialog, Keadaan, useKonten } from "@/components/Konten";
import { MAIN, PageHead, SiteFrame } from "@/components/Site";
import {
  chip,
  INPUT,
  LABEL,
  PANEL,
  PRIMARY_BUTTON,
  TEXT_BUTTON,
} from "@/components/gaya";
import { HARI, SEMESTER, type Item, type Jadwal } from "@/lib/konten";

const STORAGE_KEY = "hms-rencana-studi";
const KOSONG: Jadwal = {
  mataKuliah: "",
  kode: "",
  sks: 2,
  semester: 1,
  kelas: "",
  hari: "Senin",
  mulai: "08:00",
  selesai: "09:40",
  ruang: "",
  dosen: "",
};

const matkul = (item: Jadwal) => (item.kode || item.mataKuliah).trim().toLowerCase();

/** Mata kuliah dengan beberapa pertemuan per minggu tetap dihitung satu kali. */
function totalSks(items: Jadwal[]) {
  return [...new Map(items.map((item) => [matkul(item), item.sks])).values()].reduce(
    (a, b) => a + b,
    0,
  );
}

const bentrok = (a: Jadwal, b: Jadwal) =>
  a.hari === b.hari && a.mulai < b.selesai && b.mulai < a.selesai;

function FormJadwal({
  awal,
  id,
  onSave,
  onDelete,
  onClose,
}: {
  awal: Jadwal;
  id: number | null;
  onSave: (data: Jadwal) => Promise<void>;
  onDelete?: () => Promise<void>;
  onClose: () => void;
}) {
  const [data, setData] = useState(awal);
  const patch = (value: Partial<Jadwal>) => setData((prev) => ({ ...prev, ...value }));
  const field = (
    key: "mataKuliah" | "kode" | "kelas" | "mulai" | "selesai" | "ruang" | "dosen",
    label: string,
    type = "text",
    required = false,
  ) => (
    <div>
      <label htmlFor={`j-${key}`} className={LABEL}>
        {label}
      </label>
      <input
        id={`j-${key}`}
        type={type}
        required={required}
        value={data[key]}
        onChange={(e) => patch({ [key]: e.target.value })}
        className={INPUT}
      />
    </div>
  );
  return (
    <FormDialog
      title={id === null ? "Tambah jadwal" : "Ubah jadwal"}
      dirty={JSON.stringify(data) !== JSON.stringify(awal)}
      onSave={() => onSave(data)}
      onDelete={onDelete}
      onClose={onClose}
    >
      <div className="grid gap-5 sm:grid-cols-[1fr_150px]">
        {field("mataKuliah", "Mata kuliah", "text", true)}
        {field("kode", "Kode (opsional)")}
      </div>
      <div className="grid grid-cols-2 gap-5 sm:grid-cols-3">
        <div>
          <label htmlFor="j-sks" className={LABEL}>
            Bobot SKS
          </label>
          <select
            id="j-sks"
            value={data.sks}
            onChange={(e) => patch({ sks: Number(e.target.value) })}
            className={INPUT}
          >
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="j-semester" className={LABEL}>
            Semester
          </label>
          <select
            id="j-semester"
            value={data.semester}
            onChange={(e) => patch({ semester: Number(e.target.value) })}
            className={INPUT}
          >
            {SEMESTER.map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </div>
        {field("kelas", "Kelas (opsional)")}
        <div>
          <label htmlFor="j-hari" className={LABEL}>
            Hari
          </label>
          <select
            id="j-hari"
            value={data.hari}
            onChange={(e) => patch({ hari: e.target.value as Jadwal["hari"] })}
            className={INPUT}
          >
            {HARI.map((hari) => (
              <option key={hari}>{hari}</option>
            ))}
          </select>
        </div>
        {field("mulai", "Jam mulai", "time", true)}
        {field("selesai", "Jam selesai", "time", true)}
      </div>
      <div className="grid gap-5 sm:grid-cols-[180px_1fr]">
        {field("ruang", "Ruang (opsional)")}
        {field("dosen", "Dosen (opsional)")}
      </div>
    </FormDialog>
  );
}

export default function JadwalPage() {
  const { items, loadError, load, save, remove, isAdmin } = useKonten("jadwal");
  const [semester, setSemester] = useState<number | null>(null);
  const [rencanaSaja, setRencanaSaja] = useState(false);
  const [dipilih, setDipilih] = useState<number[]>([]);
  const [form, setForm] = useState<{ id: number | null; awal: Jadwal } | null>(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
      if (Array.isArray(saved)) setDipilih(saved.filter(Number.isInteger));
    } catch {
      // Penyimpanan browser tidak tersedia: rencana hanya berlaku selama halaman terbuka.
    }
  }, []);

  function simpanPilihan(next: number[]) {
    setDipilih(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Lihat keterangan di atas.
    }
  }
  const toggle = (id: number) =>
    simpanPilihan(
      dipilih.includes(id) ? dipilih.filter((n) => n !== id) : [...dipilih, id],
    );

  const rencana = useMemo(
    () => (items ?? []).filter((item) => dipilih.includes(item.id)),
    [items, dipilih],
  );
  const pasanganBentrok = useMemo(
    () =>
      rencana.flatMap((a, i) =>
        rencana
          .slice(i + 1)
          .filter((b) => bentrok(a, b))
          .map((b) => [a, b] as const),
      ),
    [rencana],
  );
  const idBentrok = new Set(pasanganBentrok.flat().map((item) => item.id));

  const tampil = (rencanaSaja ? rencana : (items ?? [])).filter(
    (item) => rencanaSaja || semester === null || item.semester === semester,
  );
  const perHari = HARI.map((hari) => ({
    hari,
    daftar: tampil
      .filter((item) => item.hari === hari)
      .sort((a, b) => a.mulai.localeCompare(b.mulai)),
  }));
  const semesterAda = SEMESTER.filter((n) => items?.some((item) => item.semester === n));

  function kartu(item: Item<Jadwal>) {
    const on = dipilih.includes(item.id);
    return (
      <li
        key={item.id}
        className={`rounded-xl border p-3 transition-colors ${
          idBentrok.has(item.id)
            ? "border-amber-400 bg-amber-400/10"
            : on
              ? "border-cyan-300/70 bg-cyan-300/10"
              : "border-white/15 bg-white/[0.05]"
        }`}
      >
        <p className="text-sm tabular-nums text-slate-300">
          {item.mulai}-{item.selesai}
        </p>
        <h3 className="mt-1 break-words text-base font-semibold leading-snug text-white">
          {item.mataKuliah}
          {item.kelas && (
            <span className="font-normal text-slate-300"> ({item.kelas})</span>
          )}
        </h3>
        <p className="mt-1.5 text-sm font-medium text-cyan-200">{item.sks} SKS</p>
        {(item.ruang || item.dosen) && (
          <p className="mt-1 break-words text-sm leading-relaxed text-slate-300">
            {[item.ruang, item.dosen].filter(Boolean).join(", ")}
          </p>
        )}
        <div className="mt-1 flex flex-wrap items-center gap-x-4">
          <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-sm text-slate-100">
            <input
              type="checkbox"
              aria-label={`Ambil ${item.mataKuliah} ${item.kelas}`.trim()}
              checked={on}
              onChange={() => toggle(item.id)}
              className="h-5 w-5 accent-cyan-300"
            />
            Ambil
          </label>
          {isAdmin && (
            <button
              type="button"
              aria-label={`Ubah jadwal ${item.mataKuliah}`}
              onClick={() => {
                const { id, ...awal } = item;
                setForm({ id, awal });
              }}
              className={TEXT_BUTTON}
            >
              Ubah
            </button>
          )}
        </div>
      </li>
    );
  }

  return (
    <SiteFrame>
      <main className={MAIN}>
        <PageHead
          title="Jadwal dan bobot kuliah"
          text="Centang mata kuliah yang Anda ambil untuk menghitung total SKS dan mengecek jadwal bentrok."
          action={
            isAdmin && (
              <button
                type="button"
                onClick={() =>
                  setForm({ id: null, awal: { ...KOSONG, semester: semester ?? 1 } })
                }
                className={PRIMARY_BUTTON}
              >
                Tambah jadwal
              </button>
            )
          }
        />
        <Keadaan
          items={items}
          loadError={loadError}
          onRetry={() => void load()}
          kosong="Jadwal kuliah belum diisi."
        >
          <div
            role="group"
            aria-label="Pilih semester"
            className="mt-10 flex flex-wrap gap-2"
          >
            <button
              type="button"
              aria-pressed={!rencanaSaja && semester === null}
              onClick={() => {
                setRencanaSaja(false);
                setSemester(null);
              }}
              className={chip(!rencanaSaja && semester === null)}
            >
              Semua
            </button>
            {semesterAda.map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={!rencanaSaja && semester === n}
                onClick={() => {
                  setRencanaSaja(false);
                  setSemester(n);
                }}
                className={chip(!rencanaSaja && semester === n)}
              >
                Semester {n}
              </button>
            ))}
            <button
              type="button"
              aria-pressed={rencanaSaja}
              onClick={() => setRencanaSaja(true)}
              className={chip(rencanaSaja)}
            >
              Rencana saya
            </button>
          </div>

          <section
            aria-label="Rencana studi"
            className={`mt-6 flex flex-wrap items-center gap-x-10 gap-y-3 p-5 ${PANEL}`}
          >
            <p className="text-slate-300">
              <span className="mr-2 text-3xl font-semibold tabular-nums text-white">
                {totalSks(rencana)}
              </span>
              SKS diambil
            </p>
            <div
              role="status"
              className="min-w-0 flex-1 basis-64 text-sm leading-relaxed"
            >
              {pasanganBentrok.length > 0 ? (
                <ul className="space-y-1 text-amber-200">
                  {pasanganBentrok.map(([a, b]) => (
                    <li key={`${a.id}-${b.id}`}>
                      Bentrok hari {a.hari}: {a.mataKuliah} ({a.mulai}-{a.selesai}) dan{" "}
                      {b.mataKuliah} ({b.mulai}-{b.selesai})
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-slate-300">
                  {rencana.length === 0
                    ? "Belum ada mata kuliah yang dicentang."
                    : "Tidak ada jadwal yang bentrok."}{" "}
                  Pilihan hanya tersimpan di browser ini, bukan pengisian KRS resmi.
                </p>
              )}
            </div>
            {rencana.length > 0 && (
              <button
                type="button"
                onClick={() => simpanPilihan([])}
                className={TEXT_BUTTON}
              >
                Kosongkan
              </button>
            )}
          </section>

          {tampil.length === 0 ? (
            <p className="mt-8 text-base text-slate-200">
              Belum ada mata kuliah di rencana Anda.
            </p>
          ) : (
            <div className="mt-8 grid gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-6">
              {perHari.map(({ hari, daftar }) => (
                <section
                  key={hari}
                  aria-label={hari}
                  className={`min-w-0 ${daftar.length === 0 ? "max-lg:hidden" : ""}`}
                >
                  <h2 className="border-b border-white/25 pb-2 text-base font-semibold text-white">
                    {hari}
                  </h2>
                  {daftar.length === 0 ? (
                    <p className="mt-3 text-sm text-slate-300">Kosong</p>
                  ) : (
                    <ul className="mt-3 space-y-3">
                      {daftar.map((item) => kartu(item))}
                    </ul>
                  )}
                </section>
              ))}
            </div>
          )}
        </Keadaan>
      </main>
      {isAdmin && form && (
        <FormJadwal
          {...form}
          onSave={(data) => save(form.id, data)}
          onDelete={form.id === null ? undefined : () => remove(form.id as number)}
          onClose={() => setForm(null)}
        />
      )}
    </SiteFrame>
  );
}
