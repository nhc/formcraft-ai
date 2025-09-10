"use server";

import { db } from "@/lib/db";
import { formResponses, forms } from "@/../db/schema";
import { eq } from "drizzle-orm";

export const submitFormResponse = async (formId: string, data: any) => {
  const [form] = await db
    .select()
    .from(forms)
    .where(eq(forms.id, formId))
    .limit(1);
  if (!form || !form.isPublished) return { ok: false };

  await db
    .insert(formResponses)
    .values({ id: crypto.randomUUID(), formId, data });
  return { ok: true };
};
