import { ensureUserExists } from "@/lib/users";
import { db } from "@/lib/db";
import { forms } from "@/../db/schema";
import { auth } from "@/lib/auth";
import { eq, desc } from "drizzle-orm";
import Link from "next/link";
import { togglePublish } from "./actions";
import { CopyButton } from "@/components/ui/copy-button";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { FilePlus2 } from "lucide-react";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const Page = async () => {
  await ensureUserExists();
  const { userId } = await auth();
  if (!userId) return <div className="p-6">Please sign in.</div>;

  const rows = await db
    .select()
    .from(forms)
    .where(eq(forms.userId, userId))
    .orderBy(desc(forms.createdAt));
  const hdrs = await headers();
  const host =
    hdrs.get("x-forwarded-host") ?? hdrs.get("host") ?? "localhost:3000";
  const proto =
    hdrs.get("x-forwarded-proto") ??
    (host.includes("localhost") ? "http" : "https");
  const envBase = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "");
  const baseUrl = envBase || `${proto}://${host}`;

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div className="text-xl font-semibold">Your Forms</div>
        <form
          action={async () => {
            "use server";
            const id = crypto.randomUUID();
            redirect(`/dashboard/form/${id}`);
          }}
        >
          <button
            type="submit"
            className="px-4 py-2 rounded-md bg-blue-500 text-white font-semibold flex items-center gap-2"
          >
            <FilePlus2 className="h-4 w-4" />
            Create New Form
          </button>
        </form>
      </div>
      {rows.length === 0 ? (
        <div className="text-sm text-muted-foreground">No forms yet.</div>
      ) : (
        <Table className="border rounded-md">
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Created</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((f: any) => {
              const isPublished = !!f.isPublished;
              const created = f.createdAt
                ? new Date(f.createdAt).toLocaleString()
                : "-";
              const shareUrl = `${baseUrl}/form/${f.id}`;
              return (
                <TableRow key={f.id}>
                  <TableCell>
                    <Link
                      className="underline"
                      href={`/dashboard/form/${f.id}?edit=true`}
                    >
                      {f.name}
                    </Link>
                  </TableCell>
                  <TableCell>
                    {isPublished ? (
                      <span className="text-green-600">Published</span>
                    ) : (
                      <span className="text-muted-foreground">Draft</span>
                    )}
                  </TableCell>
                  <TableCell>{created}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2 justify-end w-full">
                      <form
                        action={async () => {
                          "use server";
                          await togglePublish(f.id);
                        }}
                      >
                        <button
                          className="px-3 py-1 border rounded-md"
                          type="submit"
                        >
                          {isPublished ? "Unpublish" : "Publish"}
                        </button>
                      </form>
                      <CopyButton text={shareUrl} disabled={!isPublished} />
                      <Link
                        className="px-3 py-1 border rounded-md bg-secondary"
                        href={`/dashboard/form/${f.id}/responses`}
                      >
                        View responses
                      </Link>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
          <TableCaption>Showing {rows.length} form(s)</TableCaption>
        </Table>
      )}
    </div>
  );
};

export default Page;
