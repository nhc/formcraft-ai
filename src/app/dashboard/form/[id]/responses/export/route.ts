import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { forms, formResponses } from "@/../db/schema";
import { and, eq } from "drizzle-orm";
import { auth } from "@/lib/auth";

export const GET = async (
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) => {
  const { id } = await params;
  const { userId } = await auth();
  if (!userId) return new NextResponse("Unauthorized", { status: 401 });

  const [form] = await db
    .select()
    .from(forms)
    .where(and(eq(forms.id, id), eq(forms.userId, userId)))
    .limit(1);
  if (!form) return new NextResponse("Not Found", { status: 404 });

  const url = new URL(req.url);
  const format = url.searchParams.get("format") || "json";

  const rows = await db
    .select()
    .from(formResponses)
    .where(eq(formResponses.formId, id));

  if (format === "csv") {
    const header = ["id", "submittedAt", "data"];
    const lines = [header.join(",")];
    for (const r of rows as any[]) {
      lines.push(
        [
          r.id,
          r.submittedAt ? new Date(r.submittedAt).toISOString() : "",
          JSON.stringify(r.data).replaceAll("\n", " "),
        ]
          .map((v) => `"${String(v).replaceAll('"', '""')}"`)
          .join(",")
      );
    }
    const csv = lines.join("\n");
    return new NextResponse(csv, {
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": `attachment; filename=responses-${id}.csv`,
      },
    });
  }

  return NextResponse.json(rows);
};
