import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { getR2Client, isR2Configured, r2Bucket, r2PublicUrl } from "@/lib/r2";

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const MAX_BYTES = 3 * 1024 * 1024;

export async function POST(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!isR2Configured()) {
      return NextResponse.json(
        { error: "Cloudflare R2 belum dikonfigurasi di .env.local." },
        { status: 500 }
      );
    }

    const formData = await req.formData();
    const file = formData.get("file");
    const folderRaw = String(formData.get("folder") ?? "posts").trim();
    const folder = folderRaw === "avatars" ? "avatars" : "posts";

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "File wajib dipilih." }, { status: 400 });
    }

    const ext = ALLOWED_TYPES[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: "Format file harus JPG, PNG, atau WebP." },
        { status: 400 }
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "Ukuran file maksimal 3 MB." },
        { status: 400 }
      );
    }

    const key = `${folder}/${userId}/${Date.now()}-${crypto.randomUUID()}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    const client = getR2Client();
    await client.send(
      new PutObjectCommand({
        Bucket: r2Bucket,
        Key: key,
        Body: buffer,
        ContentType: file.type,
      })
    );

    return NextResponse.json(
      { key, url: `${r2PublicUrl}/${key}` },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/upload error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal upload ke R2." },
      { status: 500 }
    );
  }
}
