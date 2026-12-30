"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useUser } from "@clerk/nextjs";
import { FOCUS_RING, PANEL, PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/components/gaya";
import type { IsiKonten, Item, JenisKonten } from "@/lib/konten";

// Hanya mengatur tombol yang terlihat. Izin sebenarnya diperiksa di /api/konten.
const ADMIN_EMAIL = "hmsuntag@gmail.com";

// Folder yang sudah dipakai halaman berita, agar pasti diterima /api/upload.
const UPLOAD_FOLDER = "posts";
const MAX_MB = 3;
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

function parseJson(text: string) {
  try {
    return text ? JSON.parse(text) : null;
  } catch {
    return null;
  }
}

async function request(url: string, init?: RequestInit) {
  const res = await fetch(url, { cache: "no-store", ...init });
  const data = parseJson(await res.text());
  if (!res.ok) throw new Error(data?.error ?? `Permintaan gagal (HTTP ${res.status}).`);
  return data;
}

export const pesan = (err: unknown) =>
  err instanceof Error ? err.message : "Kesalahan jaringan.";

export function useKonten<J extends JenisKonten>(jenis: J) {
  type Isi = Item<IsiKonten[J]>;
  const { user } = useUser();
  const isAdmin = Boolean(
    user?.emailAddresses.some(
      (item) =>
        item.emailAddress.trim().toLowerCase() === ADMIN_EMAIL &&
        item.verification?.status === "verified",
    ),
  );
  const [items, setItems] = useState<Isi[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const data = await request(`/api/konten?jenis=${jenis}`);
      setItems(Array.isArray(data?.items) ? data.items : []);
    } catch (err) {
      setLoadError(pesan(err));
    }
  }, [jenis]);

  useEffect(() => {
    void load();
  }, [load]);

  async function save(id: number | null, data: IsiKonten[J]) {
    await request(id === null ? "/api/konten" : `/api/konten/${id}`, {
      method: id === null ? "POST" : "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jenis, data }),
    });
    await load();
  }
  async function remove(id: number) {
    await request(`/api/konten/${id}`, { method: "DELETE" });
    await load();
  }
  return { items, loadError, load, save, remove, isAdmin };
}

export async function unggahFoto(file: File): Promise<string> {
  if (!PHOTO_TYPES.includes(file.type))
    throw new Error(`${file.name}: format harus JPG, PNG, atau WebP.`);
  if (file.size > MAX_MB * 1024 * 1024)
    throw new Error(
      `${file.name}: ${(file.size / 1024 / 1024).toFixed(1)} MB, maksimal ${MAX_MB} MB.`,
    );
  const fd = new FormData();
  fd.append("file", file);
  fd.append("folder", UPLOAD_FOLDER);
  const data = await request("/api/upload", { method: "POST", body: fd });
  if (!data?.url) throw new Error(`${file.name}: server tidak mengirim alamat foto.`);
  return data.url;
}

/** Keadaan memuat, gagal, dan kosong yang sama untuk setiap halaman. */
export function Keadaan({
  items,
  loadError,
  onRetry,
  kosong,
  children,
}: {
  items: unknown[] | null;
  loadError: string | null;
  onRetry: () => void;
  kosong: string;
  children: React.ReactNode;
}) {
  if (loadError) {
    return (
      <div role="alert" className={`mt-10 max-w-xl p-6 ${PANEL}`}>
        <h2 className="text-lg font-semibold text-white">Data belum bisa ditampilkan</h2>
        <p className="mt-2 text-sm text-slate-300">{loadError}</p>
        <button type="button" onClick={onRetry} className={`mt-5 ${SECONDARY_BUTTON}`}>
          Muat ulang
        </button>
      </div>
    );
  }
  if (!items) {
    return (
      <div role="status" className="mt-10 space-y-6">
        <span className="sr-only">Memuat data...</span>
        <div className="h-12 rounded-lg bg-white/5 motion-safe:animate-pulse" />
        <div className="h-72 rounded-2xl bg-white/5 motion-safe:animate-pulse" />
      </div>
    );
  }
  if (items.length === 0)
    return <p className={`mt-10 p-6 text-base text-slate-200 ${PANEL}`}>{kosong}</p>;
  return children;
}

export function Modal({
  labelledBy,
  onClose,
  className,
  onKeyDown,
  children,
}: {
  labelledBy: string;
  onClose: () => void;
  className: string;
  onKeyDown?: (e: React.KeyboardEvent) => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = previous;
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      onKeyDown={onKeyDown}
      onCancel={(e) => {
        // Batal memilih file juga mengirim peristiwa ini; jangan menutup formulir.
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        onClose();
      }}
      className={`m-auto w-[calc(100%-2rem)] rounded-2xl border border-white/20 bg-[#0f212c] p-0 text-slate-100 shadow-2xl backdrop:bg-black/80 ${className}`}
    >
      {children}
    </dialog>
  );
}

/** Formulir admin: menyimpan, menghapus, dan menahan perubahan yang belum disimpan. */
export function FormDialog({
  title,
  dirty,
  uploading = false,
  onSave,
  onDelete,
  onClose,
  children,
}: {
  title: string;
  dirty: boolean;
  uploading?: boolean;
  onSave: () => Promise<void>;
  onDelete?: () => Promise<void>;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busy = working || uploading;

  async function run(action: () => Promise<void>) {
    if (busy) return;
    setWorking(true);
    setError(null);
    try {
      await action();
      onClose();
    } catch (err) {
      setError(pesan(err));
      setWorking(false);
    }
  }
  function close() {
    if (busy) return;
    if (dirty && !window.confirm("Isian belum disimpan. Tutup dan buang perubahan?"))
      return;
    onClose();
  }

  return (
    <Modal labelledBy="form-judul" onClose={close} className="max-w-2xl">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void run(onSave);
        }}
        className="space-y-5 p-5 sm:p-6"
      >
        <h2 id="form-judul" className="text-xl font-semibold text-white">
          {title}
        </h2>
        {children}
        {error && (
          <p
            role="alert"
            className="rounded-lg border border-rose-400/50 bg-[#33151f] px-4 py-3 text-sm text-rose-100"
          >
            {error}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-3 border-t border-white/15 pt-5">
          {onDelete && (
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                if (window.confirm("Hapus data ini? Tindakan ini tidak bisa dibatalkan."))
                  void run(onDelete);
              }}
              className={`mr-auto min-h-[44px] rounded-lg px-3 text-sm font-medium text-rose-200 hover:bg-rose-400/15 disabled:opacity-60 ${FOCUS_RING}`}
            >
              Hapus
            </button>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={close}
            className={SECONDARY_BUTTON}
          >
            Batal
          </button>
          <button type="submit" disabled={busy} className={PRIMARY_BUTTON}>
            {working ? "Memproses..." : "Simpan"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
