"use server";

import { db } from "@/lib/db";
import { forms } from "../../../../../db/schema";
import { eq } from "drizzle-orm";

export const saveFormSchema = async (
  formId: string,
  name: string,
  schema: any
) => {
  await db.update(forms).set({ name, schema }).where(eq(forms.id, formId));
};
