import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { forms, formResponses } from "@/../db/schema";
import { and, eq, sql } from "drizzle-orm";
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

  const [countRow] = await db
    .select({ total: sql<number>`cast(count(*) as int)` })
    .from(formResponses)
    .where(eq(formResponses.formId, id));

  return NextResponse.json({ total: countRow?.total ?? 0 });
};
