import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { posts } from "@/db/schema";
import { alamatGambarSah, galat, gagal, tolakSelainAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";

const CATEGORIES = ["Pengumuman", "Kegiatan", "Akademik", "Divisi"];

type Context = { params: Promise<{ id: string }> };

async function findPost(rawId: string) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) return null;
  const [post] = await db.select().from(posts).where(eq(posts.id, id)).limit(1);
  return post ?? null;
}

export async function PATCH(req: Request, { params }: Context) {
  try {
    const rejected = await tolakSelainAdmin();
    if (rejected) return rejected;

    const post = await findPost((await params).id);
    if (!post) return gagal("Berita tidak ditemukan. Mungkin sudah dihapus.", 404);

    const body = await req.json().catch(() => null);
    const title = typeof body?.title === "string" ? body.title.trim() : "";
    const content = typeof body?.content === "string" ? body.content.trim() : "";
    const category = body?.category;
    const imageUrl = body?.imageUrl || null;

    if (!title || !content) return gagal("Judul dan isi berita tidak boleh kosong.", 400);
    if (title.length > 200) return gagal("Judul maksimal 200 karakter.", 400);
    if (!CATEGORIES.includes(category) && category !== post.category) {
      return gagal("Kategori tidak dikenal.", 400);
    }
    if (
      imageUrl !== null &&
      imageUrl !== post.imageUrl &&
      !(typeof imageUrl === "string" && alamatGambarSah(imageUrl))
    ) {
      return gagal("Alamat gambar tidak valid.", 400);
    }

    const plain = content.replace(/\s+/g, " ");
    const excerpt = plain.length > 160 ? `${plain.slice(0, 157).trimEnd()}...` : plain;

    await db
      .update(posts)
      .set({ title, content, category, imageUrl, excerpt })
      .where(eq(posts.id, post.id));

    return NextResponse.json({
      post: { ...post, title, content, category, imageUrl, excerpt },
    });
  } catch (error) {
    return galat(
      "PATCH /api/posts/[id]",
      error,
      "Server gagal menyimpan perubahan berita.",
    );
  }
}

export async function DELETE(_req: Request, { params }: Context) {
  try {
    const rejected = await tolakSelainAdmin();
    if (rejected) return rejected;

    const post = await findPost((await params).id);
    if (!post) return gagal("Berita tidak ditemukan. Mungkin sudah dihapus.", 404);

    await db.delete(posts).where(eq(posts.id, post.id));
    return NextResponse.json({ ok: true });
  } catch (error) {
    return galat("DELETE /api/posts/[id]", error, "Server gagal menghapus berita.");
  }
}
