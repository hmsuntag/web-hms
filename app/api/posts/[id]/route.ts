import { NextResponse } from "next/server";
import { currentUser } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { posts } from "@/db/schema";

export const dynamic = "force-dynamic";

const ADMIN_EMAIL = "hmsuntag@gmail.com";
const CATEGORIES = ["Pengumuman", "Kegiatan", "Akademik", "Divisi"];

type Context = { params: Promise<{ id: string }> };

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

/** Mengembalikan respons penolakan, atau null bila pengirim adalah admin. */
async function rejectNonAdmin() {
  const user = await currentUser();
  if (!user) return fail("Silakan masuk terlebih dahulu.", 401);
  const isAdmin = user.emailAddresses.some(
    (item) =>
      item.emailAddress.trim().toLowerCase() === ADMIN_EMAIL &&
      item.verification?.status === "verified"
  );
  return isAdmin ? null : fail("Hanya admin yang boleh mengubah atau menghapus berita.", 403);
}

async function findPost(rawId: string) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) return null;
  const [post] = await db.select().from(posts).where(eq(posts.id, id)).limit(1);
  return post ?? null;
}

export async function PATCH(req: Request, { params }: Context) {
  try {
    const rejected = await rejectNonAdmin();
    if (rejected) return rejected;

    const post = await findPost((await params).id);
    if (!post) return fail("Berita tidak ditemukan. Mungkin sudah dihapus.", 404);

    const body = await req.json().catch(() => null);
    const title = typeof body?.title === "string" ? body.title.trim() : "";
    const content = typeof body?.content === "string" ? body.content.trim() : "";
    const category = body?.category;
    const imageUrl = body?.imageUrl || null;

    if (!title || !content) return fail("Judul dan isi berita tidak boleh kosong.", 400);
    if (title.length > 200) return fail("Judul maksimal 200 karakter.", 400);
    if (!CATEGORIES.includes(category) && category !== post.category) {
      return fail("Kategori tidak dikenal.", 400);
    }
    if (
      imageUrl !== null &&
      imageUrl !== post.imageUrl &&
      !(typeof imageUrl === "string" && /^(https:\/\/|\/(?!\/))/.test(imageUrl))
    ) {
      return fail("Alamat gambar tidak valid.", 400);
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
    console.error("PATCH /api/posts/[id] gagal:", error);
    return fail("Server gagal menyimpan perubahan berita.", 500);
  }
}

export async function DELETE(_req: Request, { params }: Context) {
  try {
    const rejected = await rejectNonAdmin();
    if (rejected) return rejected;

    const post = await findPost((await params).id);
    if (!post) return fail("Berita tidak ditemukan. Mungkin sudah dihapus.", 404);

    await db.delete(posts).where(eq(posts.id, post.id));
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/posts/[id] gagal:", error);
    return fail("Server gagal menghapus berita.", 500);
  }
}
