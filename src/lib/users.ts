import { db } from "./db";
import { users } from "../../db/schema";
import { auth, currentUser } from "./auth";
import { eq } from "drizzle-orm";

export const ensureUserExists = async () => {
  const { userId } = await auth();
  if (!userId) return null;

  const existing = await db
    .select()
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  if (existing.length > 0) return existing[0];

  const cu = await currentUser();
  const email = cu?.emailAddresses?.[0]?.emailAddress ?? null;

  const inserted = await db
    .insert(users)
    .values({ id: userId, email: email ?? "" })
    .returning();
  return inserted[0] ?? null;
};
