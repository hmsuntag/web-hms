// Aturan isian anggota, dipakai saat anggota menyimpan biodata dan saat admin mengubahnya.

export function periksaAnggota(body: Record<string, unknown> | null) {
  const teks = (...values: unknown[]) =>
    String(values.find((value) => value !== undefined && value !== null) ?? "").trim();
  const fullName = teks(body?.fullName);
  const nim = teks(body?.nim);
  const angkatan = teks(body?.angkatan, body?.batchYear);
  const divisi = teks(body?.divisi, body?.division) || "Anggota Biasa";
  const status = body?.status === "Alumni" ? "Alumni" : "Aktif";
  const tahunMaks = new Date().getFullYear() + 1;

  if (fullName.length < 3 || fullName.length > 120)
    return { error: "Nama lengkap harus 3 sampai 120 karakter." };
  if (!/^[0-9A-Za-z.\-/]{5,25}$/.test(nim))
    return { error: "NIM harus 5 sampai 25 karakter tanpa spasi." };
  if (
    !/^\d{4}$/.test(angkatan) ||
    Number(angkatan) < 1960 ||
    Number(angkatan) > tahunMaks
  )
    return { error: `Angkatan harus 4 angka, antara 1960 dan ${tahunMaks}.` };
  if (divisi.length > 80) return { error: "Divisi maksimal 80 karakter." };
  return { data: { fullName, nim, angkatan, divisi, status } };
}
