import { ensureUserExists } from "@/lib/users";
import { Builder } from "./Builder";
import { db } from "@/lib/db";
import { forms } from "@/../db/schema";
import { eq } from "drizzle-orm";
import Link from "next/link";

const Page = async ({ params }: { params: Promise<{ id: string }> }) => {
  await ensureUserExists();
  const { id } = await params;
  const [form] = await db.select().from(forms).where(eq(forms.id, id)).limit(1);
  const name = (form as any)?.name ?? "";
  const schema = (form as any)?.schema ?? null;
  return (
    <div className="p-6 space-y-4">
      <Link className="text-sm underline" href="/dashboard">
        ← Back to Dashboard
      </Link>
      <div className="text-xl font-semibold">Form Builder</div>
      <Builder formId={id} />
      {/* TODO: pass initial name/schema to Builder when wiring full state */}
    </div>
  );
};

export default Page;
