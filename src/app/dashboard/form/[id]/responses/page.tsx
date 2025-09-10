import { db } from "@/lib/db";
import { forms, formResponses } from "@/../db/schema";
import { and, desc, eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import Link from "next/link";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { BarChart3, CheckCircle2, CalendarDays } from "lucide-react";
import { RealtimeTotal } from "./RealtimeTotal";
import { Suspense } from "react";

const Page = async ({ params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  const { userId } = await auth();
  if (!userId) return <div className="p-6">Please sign in.</div>;

  const [form] = await db
    .select()
    .from(forms)
    .where(and(eq(forms.id, id), eq(forms.userId, userId)))
    .limit(1);
  if (!form) {
    return (
      <div className="p-6">
        <div className="text-sm text-muted-foreground">Form not found.</div>
      </div>
    );
  }

  const responses = await db
    .select()
    .from(formResponses)
    .where(eq(formResponses.formId, id))
    .orderBy(desc(formResponses.submittedAt))
    .limit(200);

  const total = responses.length;
  const schema: any = (form as any).schema ?? {};
  const fields: Array<any> = Array.isArray(schema?.fields) ? schema.fields : [];

  const resolveDisplayValue = (field: any, value: any) => {
    if (value == null) return "";
    if (field?.type === "select" && Array.isArray(field?.options)) {
      const match = field.options.find((opt: any) => {
        const optVal = opt?.value ?? opt;
        return String(optVal) === String(value);
      });
      if (match) return match?.label ?? String(match?.value ?? value);
    }
    if (typeof value === "boolean") return value ? "Yes" : "No";
    return String(value);
  };

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold">Responses</h2>
          <div className="text-sm text-muted-foreground">
            Form name:{" "}
            <span className="font-semibold text-xl">{(form as any).name}</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <a
            className="px-3 py-1 border rounded-md bg-blue-500 text-white"
            href={`/dashboard/form/${id}/responses/export?format=csv`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Export CSV
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-md border p-4">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <BarChart3 className="h-4 w-4" /> Total submissions
          </div>
          <Suspense
            fallback={<div className="text-2xl font-semibold">{total}</div>}
          >
            <RealtimeTotal formId={id} initial={total} />
          </Suspense>
        </div>
        <div className="rounded-md border p-4">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <CheckCircle2 className="h-4 w-4" /> Published
          </div>
          <div className="text-2xl font-semibold">
            {(form as any).isPublished ? "Yes" : "No"}
          </div>
        </div>
        <div className="rounded-md border p-4">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <CalendarDays className="h-4 w-4" /> Created
          </div>
          <div className="text-2xl font-semibold">
            {form.createdAt
              ? new Date(form.createdAt as any).toLocaleDateString()
              : "-"}
          </div>
        </div>
      </div>
      <h2 className="text-lg font-semibold">Response Data</h2>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              {fields.map((f: any) => (
                <TableHead key={f.name}>{f.label ?? f.name}</TableHead>
              ))}
              <TableHead>Submitted</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody id="responses-body">
            {responses.map((r: any) => (
              <TableRow key={r.id}>
                {fields.map((f: any) => (
                  <TableCell key={`${r.id}_${f.name}`}>
                    {resolveDisplayValue(f, r?.data?.[f.name])}
                  </TableCell>
                ))}
                <TableCell className="whitespace-nowrap">
                  {r.submittedAt
                    ? new Date(r.submittedAt).toLocaleString()
                    : ""}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

export default Page;
