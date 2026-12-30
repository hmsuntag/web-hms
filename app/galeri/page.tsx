"use client";

import { useMemo, useState } from "react";
import {
  FormDialog,
  Keadaan,
  Modal,
  PHOTO_TYPES,
  pesan,
  unggahFoto,
  useKonten,
} from "@/components/Konten";
import { MAIN, PageHead, SiteFrame } from "@/components/Site";
import {
  INPUT,
  LABEL,
  PRIMARY_BUTTON,
  SECONDARY_BUTTON,
  TEXT_BUTTON,
} from "@/components/gaya";
import { MAKS_FOTO, type Galeri, type Item } from "@/lib/konten";

const KOSONG: Galeri = { judul: "", tanggal: "", deskripsi: "", foto: [] };

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

function FormGaleri({
  awal,
  id,
  onSave,
  onDelete,
  onClose,
}: {
  awal: Galeri;
  id: number | null;
  onSave: (data: Galeri) => Promise<void>;
  onDelete?: () => Promise<void>;
  onClose: () => void;
}) {
  const [data, setData] = useState(awal);
  const [progress, setProgress] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const patch = (value: Partial<Galeri>) => setData((prev) => ({ ...prev, ...value }));

  async function upload(files: File[]) {
    const daftar = files.slice(0, MAKS_FOTO - data.foto.length);
    const gagal: string[] = [];
    if (daftar.length < files.length)
      gagal.push(`Maksimal ${MAKS_FOTO} foto per kegiatan.`);
    for (const [i, file] of daftar.entries()) {
      setProgress(`Mengunggah ${i + 1} dari ${daftar.length}...`);
      try {
        const url = await unggahFoto(file);
        setData((prev) => ({ ...prev, foto: [...prev.foto, { url, keterangan: "" }] }));
      } catch (err) {
        gagal.push(pesan(err));
      }
    }
    setProgress(null);
    setUploadError(gagal.join(" ") || null);
  }

  return (
    <FormDialog
      title={id === null ? "Tambah kegiatan" : "Ubah kegiatan"}
      dirty={JSON.stringify(data) !== JSON.stringify(awal)}
      uploading={progress !== null}
      onSave={() => onSave(data)}
      onDelete={onDelete}
      onClose={onClose}
    >
      <div className="grid gap-5 sm:grid-cols-[1fr_190px]">
        <div>
          <label htmlFor="g-judul" className={LABEL}>
            Nama kegiatan
          </label>
          <input
            id="g-judul"
            required
            value={data.judul}
            onChange={(e) => patch({ judul: e.target.value })}
            className={INPUT}
          />
        </div>
        <div>
          <label htmlFor="g-tanggal" className={LABEL}>
            Tanggal
          </label>
          <input
            id="g-tanggal"
            type="date"
            required
            value={data.tanggal}
            onChange={(e) => patch({ tanggal: e.target.value })}
            className={INPUT}
          />
        </div>
      </div>
      <div>
        <label htmlFor="g-deskripsi" className={LABEL}>
          Deskripsi (opsional)
        </label>
        <textarea
          id="g-deskripsi"
          rows={3}
          value={data.deskripsi}
          onChange={(e) => patch({ deskripsi: e.target.value })}
          className={`${INPUT} h-auto py-3`}
        />
      </div>
      <div>
        <p className={LABEL}>Foto (foto pertama menjadi sampul)</p>
        {data.foto.length > 0 && (
          <ul className="mb-4 space-y-3">
            {data.foto.map((foto, i) => (
              <li key={foto.url + i} className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={foto.url}
                  alt=""
                  className="h-14 w-20 shrink-0 rounded-lg bg-black/30 object-cover"
                />
                <input
                  aria-label={`Keterangan foto ${i + 1}`}
                  placeholder="Keterangan foto"
                  value={foto.keterangan}
                  onChange={(e) =>
                    patch({
                      foto: data.foto.map((item, n) =>
                        n === i ? { ...item, keterangan: e.target.value } : item,
                      ),
                    })
                  }
                  className={INPUT}
                />
                <button
                  type="button"
                  aria-label={`Keluarkan foto ${i + 1}`}
                  onClick={() => patch({ foto: data.foto.filter((_, n) => n !== i) })}
                  className={`shrink-0 ${TEXT_BUTTON}`}
                >
                  Keluarkan
                </button>
              </li>
            ))}
          </ul>
        )}
        <label
          className={`relative cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-cyan-300 ${SECONDARY_BUTTON}`}
        >
          {progress ?? "Pilih foto"}
          <input
            id="g-foto"
            type="file"
            multiple
            accept={PHOTO_TYPES.join(",")}
            disabled={progress !== null}
            onChange={(e) => {
              void upload([...(e.target.files ?? [])]);
              e.target.value = "";
            }}
            className="sr-only"
          />
        </label>
        <p className="mt-2 text-sm text-slate-300">
          Bisa beberapa sekaligus. JPG, PNG, atau WebP, maksimal 3 MB per foto.
        </p>
        {uploadError && (
          <p role="alert" className="mt-2 text-sm text-rose-200">
            {uploadError}
          </p>
        )}
      </div>
    </FormDialog>
  );
}

function Penampil({ album, onClose }: { album: Galeri; onClose: () => void }) {
  const [index, setIndex] = useState(0);
  const foto = album.foto[index];
  const geser = (arah: number) =>
    setIndex((i) => (i + arah + album.foto.length) % album.foto.length);
  return (
    <Modal
      labelledBy="penampil-judul"
      onClose={onClose}
      className="max-w-5xl"
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") geser(1);
        if (e.key === "ArrowLeft") geser(-1);
      }}
    >
      <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <h2
          id="penampil-judul"
          className="min-w-0 break-words text-lg font-semibold text-white"
        >
          {album.judul}
        </h2>
        <button
          type="button"
          onClick={onClose}
          className={`shrink-0 ${SECONDARY_BUTTON}`}
        >
          Tutup
        </button>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={foto.url}
        alt={foto.keterangan || `${album.judul}, foto ${index + 1}`}
        className="h-[62dvh] w-full bg-black/40 object-contain"
      />
      <div className="px-4 py-4 sm:px-6">
        <div className="flex items-center justify-between gap-4">
          <p aria-live="polite" className="min-w-0 break-words text-base text-slate-100">
            {foto.keterangan || `Foto ${index + 1}`}
            <span className="ml-3 whitespace-nowrap text-sm tabular-nums text-slate-300">
              {index + 1} dari {album.foto.length}
            </span>
          </p>
          {album.foto.length > 1 && (
            <div className="flex shrink-0 gap-2">
              <button
                type="button"
                onClick={() => geser(-1)}
                className={SECONDARY_BUTTON}
              >
                Sebelumnya
              </button>
              <button type="button" onClick={() => geser(1)} className={SECONDARY_BUTTON}>
                Berikutnya
              </button>
            </div>
          )}
        </div>
        {album.deskripsi && (
          <p className="mt-3 max-w-prose whitespace-pre-line break-words text-sm leading-relaxed text-slate-300">
            {album.deskripsi}
          </p>
        )}
      </div>
    </Modal>
  );
}

export default function GaleriPage() {
  const { items, loadError, load, save, remove, isAdmin } = useKonten("galeri");
  const [buka, setBuka] = useState<Item<Galeri> | null>(null);
  const [form, setForm] = useState<{ id: number | null; awal: Galeri } | null>(null);
  const albums = useMemo(
    () => [...(items ?? [])].sort((a, b) => b.tanggal.localeCompare(a.tanggal)),
    [items],
  );

  return (
    <SiteFrame>
      <main className={MAIN}>
        <PageHead
          title="Galeri kegiatan"
          text="Dokumentasi kegiatan HMS UNTAG Samarinda."
          action={
            isAdmin && (
              <button
                type="button"
                onClick={() => setForm({ id: null, awal: KOSONG })}
                className={PRIMARY_BUTTON}
              >
                Tambah kegiatan
              </button>
            )
          }
        />
        <Keadaan
          items={items}
          loadError={loadError}
          onRetry={() => void load()}
          kosong="Belum ada dokumentasi kegiatan."
        >
          <ul className="mt-10 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {albums.map((album, i) => (
              <li key={album.id} className={i === 0 ? "sm:col-span-2" : ""}>
                <article className="group relative">
                  <div
                    className={`overflow-hidden rounded-2xl border border-white/15 bg-black/30 ${
                      i === 0 ? "aspect-[4/3] sm:aspect-[2/1]" : "aspect-[4/3]"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={album.foto[0].url}
                      alt=""
                      loading={i === 0 ? "eager" : "lazy"}
                      className="h-full w-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-[1.03]"
                    />
                  </div>
                  <h2
                    className={`mt-4 text-balance break-words font-semibold leading-snug text-white ${
                      i === 0 ? "text-2xl" : "text-lg"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setBuka(album)}
                      className="text-left after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:outline-cyan-300"
                    >
                      {album.judul}
                    </button>
                  </h2>
                  <p className="mt-1 text-sm text-slate-300">
                    {dateFormat.format(new Date(album.tanggal))}, {album.foto.length} foto
                  </p>
                </article>
                {isAdmin && (
                  <button
                    type="button"
                    aria-label={`Ubah ${album.judul}`}
                    onClick={() => {
                      const { id, ...awal } = album;
                      setForm({ id, awal });
                    }}
                    className={TEXT_BUTTON}
                  >
                    Ubah
                  </button>
                )}
              </li>
            ))}
          </ul>
        </Keadaan>
      </main>
      {buka && <Penampil album={buka} onClose={() => setBuka(null)} />}
      {isAdmin && form && (
        <FormGaleri
          {...form}
          onSave={(data) => save(form.id, data)}
          onDelete={form.id === null ? undefined : () => remove(form.id as number)}
          onClose={() => setForm(null)}
        />
      )}
    </SiteFrame>
  );
}
