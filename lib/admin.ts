import { auth, clerkClient } from "@clerk/nextjs/server";

export async function requireAdmin() {
  const { userId } = await auth();
  if (!userId) {
    return { ok: false as const, status: 401, error: "Unauthorized" };
  }

  const client = await clerkClient();
  const user = await client.users.getUser(userId);
  const role = (user.publicMetadata?.role as string | undefined) ?? "";

  if (role !== "admin" && role !== "superadmin") {
    return { ok: false as const, status: 403, error: "Forbidden: admin only" };
  }

  return {
    ok: true as const,
    userId,
    authorName:
      user.fullName ||
      user.primaryEmailAddress?.emailAddress ||
      "Pengurus HMS",
  };
}
