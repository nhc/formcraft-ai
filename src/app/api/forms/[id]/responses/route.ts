import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { forms, formResponses } from "@/../db/schema";
import { and, desc, eq } from "drizzle-orm";
import { auth } from "@/lib/auth";

export const GET = async (
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) => {
  const { userId } = await auth();
  if (!userId) return new NextResponse("Unauthorized", { status: 401 });

  const { id } = await params;

  const [form] = await db
    .select()
    .from(forms)
    .where(and(eq(forms.id, id), eq(forms.userId, userId)))
    .limit(1);
  if (!form) return new NextResponse("Not Found", { status: 404 });

  const rows = await db
    .select()
    .from(formResponses)
    .where(eq(formResponses.formId, id))
    .orderBy(desc(formResponses.submittedAt))
    .limit(200);

  return NextResponse.json(rows);
};
