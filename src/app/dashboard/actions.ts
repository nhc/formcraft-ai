"use server";

import { db } from "@/lib/db";
import { formResponses, forms } from "@/../db/schema";
import { and, desc, eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";

export const togglePublish = async (formId: string) => {
  const { userId } = await auth();
  if (!userId) return;

  const existing = await db
    .select()
    .from(forms)
    .where(and(eq(forms.id, formId), eq(forms.userId, userId)))
    .limit(1);

  const row = existing[0] as any;
  if (!row) return;

  await db
    .update(forms)
    .set({ isPublished: !row.isPublished })
    .where(eq(forms.id, formId));

  revalidatePath("/dashboard");
};

export const getFormResponses = async (formId: string) => {
  const { userId } = await auth();
  if (!userId) return [];
  const owner = await db
    .select({ userId: forms.userId })
    .from(forms)
    .where(eq(forms.id, formId))
    .limit(1);
  if (!owner[0] || owner[0].userId !== userId) return [];
  const rows = await db
    .select()
    .from(formResponses)
    .where(eq(formResponses.formId, formId))
    .orderBy(desc(formResponses.submittedAt))
    .limit(50);
  return rows as any[];
};
