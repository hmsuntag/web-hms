import { NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { members, posts } from "@/db/schema";

export async function GET() {
  try {
    const { userId } = await auth();
    const rows = await db.select().from(posts).orderBy(desc(posts.createdAt));
    const formatted = rows.map((row) => ({
      ...row,
      isOwner: Boolean(userId && row.authorId === userId),
    }));
    return NextResponse.json({ posts: formatted });
  } catch (err) {
    console.error("GET /api/posts error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Database error" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const title = String(body.title ?? "").trim();
    const category = String(body.category ?? "Pengumuman").trim() || "Pengumuman";
    const content = String(body.content ?? "").trim();
    const excerptInput = String(body.excerpt ?? "").trim();
    const imageUrl =
      typeof body.imageUrl === "string" && body.imageUrl.trim()
        ? body.imageUrl.trim()
        : null;

    if (!title || !content) {
      return NextResponse.json(
        { error: "Judul dan isi berita wajib diisi." },
        { status: 400 }
      );
    }

    const [member] = await db
      .select()
      .from(members)
      .where(eq(members.clerkUserId, userId))
      .limit(1);

    const user = await currentUser();
    const authorName =
      member?.fullName ||
      user?.fullName ||
      user?.primaryEmailAddress?.emailAddress ||
      "Pengurus HMS";

    const excerpt =
      excerptInput || (content.length > 140 ? `${content.slice(0, 140)}...` : content);

    const [created] = await db
      .insert(posts)
      .values({
        title,
        category,
        excerpt,
        content,
        imageUrl,
        authorId: userId,
        authorName,
      })
      .returning();

    return NextResponse.json({ post: { ...created, isOwner: true } }, { status: 201 });
  } catch (err) {
    console.error("POST /api/posts error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Database error" },
      { status: 500 }
    );
  }
}
