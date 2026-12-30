"use client";

import { useEffect, useState } from "react";
import { INPUT, PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/components/gaya";

interface OtpVerificationBoxProps {
  defaultEmail?: string;
  purpose?: string;
  onVerified?: (email: string) => void;
}

export function OtpVerificationBox({
  defaultEmail = "",
  purpose = "verify",
  onVerified,
}: OtpVerificationBoxProps) {
  const [email, setEmail] = useState(defaultEmail);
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

  async function handleSendCode() {
    setError(null);
    setMessage(null);
    setVerified(false);
    setLoadingSend(true);

    try {
      const res = await fetch("/api/auth/send-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, purpose }),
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
    <form onSubmit={handleVerifyCode} className="space-y-5 p-2 text-slate-100">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold">Verifikasi OTP Email</h3>
          <p className="mt-1 text-sm text-slate-300">
            Kode 6 digit berlaku 10 menit, maksimal 5 percobaan, sekali pakai.
          </p>
        </div>
        {verified && (
          <span className="rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-medium text-emerald-300">
            Terverifikasi
          </span>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-200">
          Email
          <input type="email" readOnly value={email} className={`mt-2 ${INPUT}`} />
        </label>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <label className="block flex-1 text-sm font-medium text-slate-200">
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
            className={`mt-2 ${INPUT} tracking-widest`}
          />
        </label>

        <button
          type="button"
          onClick={handleSendCode}
          disabled={loadingSend || cooldown > 0}
          className={`min-h-[48px] ${SECONDARY_BUTTON}`}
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
          className={PRIMARY_BUTTON}
        >
          {loadingVerify ? "Memverifikasi..." : "Verifikasi"}
        </button>
      </div>

      {message && (
        <p role="status" className="text-sm text-emerald-200">
          {message}
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-rose-200">
          {error}
        </p>
      )}
    </form>
  );
}
