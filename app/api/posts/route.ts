import { NextResponse } from "next/server";
import { currentUser } from "@clerk/nextjs/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { members, posts } from "@/db/schema";
import { alamatGambarSah, galat, gagal, tolakSelainAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";

const CATEGORIES = ["Pengumuman", "Kegiatan", "Akademik", "Divisi"];

// ID akun penulis (authorId) sengaja tidak dikirim ke publik.
const PUBLIC_COLUMNS = {
  id: posts.id,
  title: posts.title,
  category: posts.category,
  excerpt: posts.excerpt,
  content: posts.content,
  imageUrl: posts.imageUrl,
  authorName: posts.authorName,
  createdAt: posts.createdAt,
};

export async function GET() {
  try {
    const rows = await db
      .select(PUBLIC_COLUMNS)
      .from(posts)
      .orderBy(desc(posts.createdAt));
    return NextResponse.json({ posts: rows });
  } catch (error) {
    return galat("GET /api/posts", error, "Berita belum bisa dimuat.");
  }
}

// Berita tampil atas nama HMS, jadi hanya admin yang boleh menerbitkan.
export async function POST(req: Request) {
  try {
    const ditolak = await tolakSelainAdmin();
    if (ditolak) return ditolak;
    const user = await currentUser();
    if (!user) return gagal("Silakan masuk terlebih dahulu.", 401);

    const body = await req.json().catch(() => null);
    const title = String(body?.title ?? "").trim();
    const category = String(body?.category ?? "Pengumuman").trim();
    const content = String(body?.content ?? "").trim();
    const imageUrl = String(body?.imageUrl ?? "").trim() || null;

    if (!title || !content) return gagal("Judul dan isi berita wajib diisi.", 400);
    if (title.length > 200) return gagal("Judul maksimal 200 karakter.", 400);
    if (!CATEGORIES.includes(category)) return gagal("Kategori tidak dikenal.", 400);
    if (imageUrl && !alamatGambarSah(imageUrl))
      return gagal("Alamat gambar tidak valid.", 400);

    const [member] = await db
      .select({ fullName: members.fullName })
      .from(members)
      .where(eq(members.clerkUserId, user.id))
      .limit(1);
    const plain = content.replace(/\s+/g, " ");
    const excerpt = plain.length > 160 ? `${plain.slice(0, 157).trimEnd()}...` : plain;

    const [post] = await db
      .insert(posts)
      .values({
        title,
        category,
        excerpt,
        content,
        imageUrl,
        authorId: user.id,
        authorName: member?.fullName || user.fullName || "Pengurus HMS",
      })
      .returning(PUBLIC_COLUMNS);
    return NextResponse.json({ post }, { status: 201 });
  } catch (error) {
    return galat("POST /api/posts", error, "Server gagal menerbitkan berita.");
  }
}
