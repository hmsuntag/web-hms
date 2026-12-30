import { NextResponse } from "next/server";
import { currentUser } from "@clerk/nextjs/server";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { getR2Client, isR2Configured, r2Bucket, r2PublicUrl } from "@/lib/r2";
import { adalahAdmin, galat, gagal } from "@/lib/admin";

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const MAX_BYTES = 3 * 1024 * 1024;

/** Memeriksa isi file, karena jenis yang dikirim browser bisa dipalsukan. */
function isiSesuai(buffer: Buffer, type: string) {
  if (type === "image/jpeg")
    return buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]));
  if (type === "image/png")
    return buffer
      .subarray(0, 8)
      .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  return (
    buffer.toString("latin1", 0, 4) === "RIFF" &&
    buffer.toString("latin1", 8, 12) === "WEBP"
  );
}

export async function POST(req: Request) {
  try {
    const user = await currentUser();
    if (!user) return gagal("Silakan masuk terlebih dahulu.", 401);

    if (!isR2Configured()) {
      return NextResponse.json(
        { error: "Cloudflare R2 belum dikonfigurasi di .env.local." },
        { status: 500 },
      );
    }

    const formData = await req.formData();
    const file = formData.get("file");
    const folderRaw = String(formData.get("folder") ?? "posts").trim();
    const folder = folderRaw === "avatars" ? "avatars" : "posts";

    // Anggota hanya mengunggah foto profil. Gambar berita, galeri, dan struktur khusus admin.
    if (folder !== "avatars" && !adalahAdmin(user))
      return gagal("Hanya admin yang boleh mengunggah gambar ini.", 403);

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "File wajib dipilih." }, { status: 400 });
    }

    const ext = ALLOWED_TYPES[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: "Format file harus JPG, PNG, atau WebP." },
        { status: 400 },
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: "Ukuran file maksimal 3 MB." }, { status: 400 });
    }

    const key = `${folder}/${user.id}/${Date.now()}-${crypto.randomUUID()}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());
    if (!isiSesuai(buffer, file.type))
      return gagal("Isi file bukan gambar yang valid.", 400);

    const client = getR2Client();
    await client.send(
      new PutObjectCommand({
        Bucket: r2Bucket,
        Key: key,
        Body: buffer,
        ContentType: file.type,
      }),
    );

    return NextResponse.json({ key, url: `${r2PublicUrl}/${key}` }, { status: 201 });
  } catch (err) {
    return galat("POST /api/upload", err, "Server gagal menyimpan gambar.");
  }
}
