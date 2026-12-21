import { NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import { sql } from "drizzle-orm";
import { db } from "@/db";

const ADMIN_EMAIL = "hmsuntag@gmail.com";
const STRUCTURE_KEY = "org_structure_v1";

async function ensureTable() {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS site_settings (
      key text PRIMARY KEY,
      value text NOT NULL,
      updated_at timestamptz NOT NULL DEFAULT now()
    )
  `);
}

async function isAdminUser() {
  const { userId } = await auth();
  if (!userId) return false;
  const user = await currentUser();
  const emails = [
    user?.primaryEmailAddress?.emailAddress,
    ...(user?.emailAddresses?.map((e) => e.emailAddress) ?? []),
  ]
    .filter((v): v is string => Boolean(v))
    .map((v) => v.trim().toLowerCase());
  return emails.includes(ADMIN_EMAIL);
}

export async function GET() {
  try {
    await ensureTable();
    const res = await db.execute(
      sql`SELECT value FROM site_settings WHERE key = ${STRUCTURE_KEY} LIMIT 1`
    );
    const rows = (res as unknown as { rows?: { value: string }[] }).rows ?? [];
    if (rows.length === 0) {
      return NextResponse.json({ coreLeadership: [], divisions: [] });
    }
    const parsed = JSON.parse(rows[0].value);
    return NextResponse.json(parsed);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal memuat struktur" },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request) {
  try {
    if (!(await isAdminUser())) {
      return NextResponse.json({ error: "Forbidden: admin only" }, { status: 403 });
    }

    const body = await req.json();
    const coreLeadership = Array.isArray(body?.coreLeadership) ? body.coreLeadership : [];
    const divisions = Array.isArray(body?.divisions) ? body.divisions : [];

    await ensureTable();
    const payload = JSON.stringify({ coreLeadership, divisions });

    await db.execute(sql`
      INSERT INTO site_settings (key, value, updated_at)
      VALUES (${STRUCTURE_KEY}, ${payload}, now())
      ON CONFLICT (key)
      DO UPDATE SET value = EXCLUDED.value, updated_at = now()
    `);

    return NextResponse.json({ ok: true, coreLeadership, divisions });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal menyimpan struktur" },
      { status: 500 }
    );
  }
}
