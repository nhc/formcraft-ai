"use server";

import { db } from "@/lib/db";
import { forms } from "../../../../../db/schema";
import { eq } from "drizzle-orm";
import { auth } from "@/lib/auth";

export const saveFormSchema = async (
  formId: string,
  name: string,
  schema: any
) => {
  const { userId } = await auth();
  if (!userId) return;

  const existing = await db
    .select()
    .from(forms)
    .where(eq(forms.id, formId))
    .limit(1);

  if (existing.length === 0) {
    await db.insert(forms).values({ id: formId, userId, name, schema });
    return;
  }

  await db.update(forms).set({ name, schema }).where(eq(forms.id, formId));
};
