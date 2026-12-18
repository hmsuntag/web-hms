"use client";

import { useEffect, useState } from "react";

interface OtpVerificationBoxProps {
  defaultEmail?: string;
  defaultName?: string;
  purpose?: string;
  onVerified?: (email: string) => void;
}

export function OtpVerificationBox({
  defaultEmail = "hmsuntag@gmail.com",
  defaultName = "Pengurus HMS",
  purpose = "verify",
  onVerified,
}: OtpVerificationBoxProps) {
  const [email, setEmail] = useState(defaultEmail);
  const [name, setName] = useState(defaultName);
  const [code, setCode] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [verified, setVerified] = useState(false);
  const [loadingSend, setLoadingSend] = useState(false);
  const [loadingVerify, setLoadingVerify] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  useEffect(() => {
    setEmail(defaultEmail);
  }, [defaultEmail]);

  useEffect(() => {
    setName(defaultName);
  }, [defaultName]);

  async function handleSendCode() {
    setError(null);
    setMessage(null);
    setVerified(false);
    setLoadingSend(true);

    try {
      const res = await fetch("/api/auth/send-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, name, purpose }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        if (typeof data.retryAfterSeconds === "number") {
          setCooldown(data.retryAfterSeconds);
        }
        setError(data.error || "Gagal mengirim kode OTP.");
        return;
      }

      setCooldown(60);
      setMessage(data.message || "Kode verifikasi terkirim (berlaku 10 menit).");
    } catch {
      setError("Terjadi gangguan jaringan saat mengirim OTP.");
    } finally {
      setLoadingSend(false);
    }
  }

  async function handleVerifyCode(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoadingVerify(true);

    try {
      const res = await fetch("/api/auth/verify-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, purpose, code: code.trim() }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data.verified) {
        setError(data.error || "Kode OTP tidak valid.");
        return;
      }

      setVerified(true);
      setCode("");
      setMessage("Email berhasil diverifikasi.");
      onVerified?.(email.trim().toLowerCase());
    } catch {
      setError("Terjadi gangguan jaringan saat verifikasi OTP.");
    } finally {
      setLoadingVerify(false);
    }
  }

  return (
    <form
      onSubmit={handleVerifyCode}
      className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/80 p-5 text-slate-100"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold">Verifikasi OTP Email</h3>
          <p className="text-xs text-slate-400">
            Kode 6 digit berlaku 10 menit, maksimal 5 percobaan, sekali pakai.
          </p>
        </div>
        {verified && (
          <span className="rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-medium text-emerald-300">
            Terverifikasi
          </span>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-xs text-slate-300">
          Email
          <input
            type="email"
            required
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setVerified(false);
            }}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-blue-500"
          />
        </label>

        <label className="block text-xs text-slate-300">
          Nama Penerima
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-blue-500"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <label className="block flex-1 text-xs text-slate-300">
          Kode OTP (6 digit)
          <input
            type="text"
            inputMode="numeric"
            pattern="\d{6}"
            maxLength={6}
            required
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            placeholder="123456"
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm tracking-widest text-white outline-none focus:border-blue-500"
          />
        </label>

        <button
          type="button"
          onClick={handleSendCode}
          disabled={loadingSend || cooldown > 0}
          className="rounded-lg border border-slate-600 bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loadingSend
            ? "Mengirim..."
            : cooldown > 0
              ? `Kirim ulang (${cooldown}s)`
              : "Kirim Kode"}
        </button>

        <button
          type="submit"
          disabled={loadingVerify || code.length !== 6}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loadingVerify ? "Memverifikasi..." : "Verifikasi"}
        </button>
      </div>

      {message && <p className="text-xs text-emerald-400">{message}</p>}
      {error && <p className="text-xs text-rose-400">{error}</p>}
    </form>
  );
}
