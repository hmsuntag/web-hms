"use client";

import { useMemo, useState } from "react";
import { FormDialog, Keadaan, useKonten } from "@/components/Konten";
import { MAIN, PageHead, SiteFrame } from "@/components/Site";
import {
  chip,
  FOCUS_RING,
  INPUT,
  LABEL,
  PRIMARY_BUTTON,
  TEXT_BUTTON,
} from "@/components/gaya";
import { JENIS_MATERI, SEMESTER, type Materi } from "@/lib/konten";

const SEMUA = "Semua";
const KOSONG: Materi = {
  judul: "",
  jenis: "Modul",
  mataKuliah: "",
  semester: 1,
  url: "",
  keterangan: "",
};

function FormMateri({
  awal,
  id,
  daftarMatkul,
  onSave,
  onDelete,
  onClose,
}: {
  awal: Materi;
  id: number | null;
  daftarMatkul: string[];
  onSave: (data: Materi) => Promise<void>;
  onDelete?: () => Promise<void>;
  onClose: () => void;
}) {
  const [data, setData] = useState(awal);
  const patch = (value: Partial<Materi>) => setData((prev) => ({ ...prev, ...value }));
  return (
    <FormDialog
      title={id === null ? "Tambah materi" : "Ubah materi"}
      dirty={JSON.stringify(data) !== JSON.stringify(awal)}
      onSave={() => onSave(data)}
      onDelete={onDelete}
      onClose={onClose}
    >
      <div>
        <label htmlFor="m-judul" className={LABEL}>
          Judul
        </label>
        <input
          id="m-judul"
          required
          value={data.judul}
          onChange={(e) => patch({ judul: e.target.value })}
          className={INPUT}
        />
      </div>
      <div className="grid gap-5 sm:grid-cols-[1fr_170px_130px]">
        <div>
          <label htmlFor="m-matkul" className={LABEL}>
            Mata kuliah
          </label>
          <input
            id="m-matkul"
            required
            list="m-daftar"
            value={data.mataKuliah}
            onChange={(e) => patch({ mataKuliah: e.target.value })}
            className={INPUT}
          />
          <datalist id="m-daftar">
            {daftarMatkul.map((nama) => (
              <option key={nama} value={nama} />
            ))}
          </datalist>
        </div>
        <div>
          <label htmlFor="m-jenis" className={LABEL}>
            Jenis
          </label>
          <select
            id="m-jenis"
            value={data.jenis}
            onChange={(e) => patch({ jenis: e.target.value as Materi["jenis"] })}
            className={INPUT}
          >
            {JENIS_MATERI.map((jenis) => (
              <option key={jenis}>{jenis}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="m-semester" className={LABEL}>
            Semester
          </label>
          <select
            id="m-semester"
            value={data.semester}
            onChange={(e) => patch({ semester: Number(e.target.value) })}
            className={INPUT}
          >
            {SEMESTER.map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <label htmlFor="m-url" className={LABEL}>
          Tautan file
        </label>
        <input
          id="m-url"
          type="url"
          required
          placeholder="https://drive.google.com/..."
          value={data.url}
          onChange={(e) => patch({ url: e.target.value })}
          className={INPUT}
        />
        <p className="mt-2 text-sm text-slate-300">
          Unggah file ke Google Drive himpunan dan atur aksesnya ke &quot;Siapa saja yang
          memiliki link&quot;. Bagikan hanya bahan yang sudah diizinkan pembuatnya.
        </p>
      </div>
      <div>
        <label htmlFor="m-ket" className={LABEL}>
          Keterangan (opsional)
        </label>
        <textarea
          id="m-ket"
          rows={2}
          value={data.keterangan}
          onChange={(e) => patch({ keterangan: e.target.value })}
          className={`${INPUT} h-auto py-3`}
        />
      </div>
    </FormDialog>
  );
}

export default function MateriPage() {
  const { items, loadError, load, save, remove, isAdmin } = useKonten("materi");
  const [query, setQuery] = useState("");
  const [jenis, setJenis] = useState<string>(SEMUA);
  const [semester, setSemester] = useState("");
  const [form, setForm] = useState<{ id: number | null; awal: Materi } | null>(null);

  const cocok = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (items ?? []).filter(
      (item) =>
        (jenis === SEMUA || item.jenis === jenis) &&
        (!semester || item.semester === Number(semester)) &&
        (!q ||
          `${item.judul} ${item.mataKuliah} ${item.keterangan}`
            .toLowerCase()
            .includes(q)),
    );
  }, [items, query, jenis, semester]);

  // Dikelompokkan per mata kuliah, urut semester lalu nama.
  const kelompok = useMemo(() => {
    const map = new Map<string, typeof cocok>();
    for (const item of cocok) {
      const key = `${item.semester}|${item.mataKuliah}`;
      map.set(key, [...(map.get(key) ?? []), item]);
    }
    return [...map].sort(([a], [b]) => a.localeCompare(b, "id"));
  }, [cocok]);

  return (
    <SiteFrame>
      <main className={MAIN}>
        <PageHead
          title="Bank materi"
          text="Modul, format laporan, dan contoh tugas Teknik Sipil, disusun per mata kuliah."
          action={
            isAdmin && (
              <button
                type="button"
                onClick={() => setForm({ id: null, awal: KOSONG })}
                className={PRIMARY_BUTTON}
              >
                Tambah materi
              </button>
            )
          }
        />
        <Keadaan
          items={items}
          loadError={loadError}
          onRetry={() => void load()}
          kosong="Belum ada materi yang dibagikan."
        >
          <div className="mt-10 grid gap-4 lg:grid-cols-[minmax(0,1fr)_180px_auto] lg:items-center">
            <input
              type="search"
              aria-label="Cari materi"
              placeholder="Cari judul atau mata kuliah"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className={INPUT}
            />
            <select
              aria-label="Saring menurut semester"
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
              className={INPUT}
            >
              <option value="">Semua semester</option>
              {SEMESTER.map((n) => (
                <option key={n} value={n}>
                  Semester {n}
                </option>
              ))}
            </select>
            <div
              role="group"
              aria-label="Saring menurut jenis"
              className="flex flex-wrap gap-2"
            >
              {[SEMUA, ...JENIS_MATERI].map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={jenis === item}
                  onClick={() => setJenis(item)}
                  className={chip(jenis === item)}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
          <p role="status" className="mt-6 text-sm text-slate-300">
            {cocok.length === 0
              ? "Tidak ada materi yang cocok."
              : `${cocok.length} materi`}
          </p>

          {kelompok.map(([key, daftar]) => (
            <section
              key={key}
              className="mt-4 grid gap-x-10 border-t border-white/20 pt-6 lg:grid-cols-[260px_minmax(0,1fr)]"
            >
              <div>
                <h2 className="text-balance text-xl font-semibold leading-snug text-white">
                  {daftar[0].mataKuliah}
                </h2>
                <p className="mt-1 text-sm text-slate-300">
                  Semester {daftar[0].semester}
                </p>
              </div>
              <ul className="mt-2 divide-y divide-white/10 lg:mt-0">
                {daftar.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-start justify-between gap-5 py-4 lg:first:pt-0"
                  >
                    <div className="min-w-0">
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`break-words rounded text-base font-semibold text-white underline decoration-white/30 underline-offset-4 hover:decoration-white ${FOCUS_RING}`}
                      >
                        {item.judul}
                        <span className="sr-only"> (buka di tab baru)</span>
                      </a>
                      {item.keterangan && (
                        <p className="mt-1.5 max-w-prose break-words text-sm leading-relaxed text-slate-300">
                          {item.keterangan}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 flex-col items-end">
                      <span className="text-sm font-medium text-cyan-200">
                        {item.jenis}
                      </span>
                      {isAdmin && (
                        <button
                          type="button"
                          aria-label={`Ubah ${item.judul}`}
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
                ))}
              </ul>
            </section>
          ))}
        </Keadaan>
      </main>
      {isAdmin && form && (
        <FormMateri
          {...form}
          daftarMatkul={[...new Set((items ?? []).map((item) => item.mataKuliah))]}
          onSave={(data) => save(form.id, data)}
          onDelete={form.id === null ? undefined : () => remove(form.id as number)}
          onClose={() => setForm(null)}
        />
      )}
    </SiteFrame>
  );
}
