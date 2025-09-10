import { db } from "@/lib/db";
import { forms } from "@/../db/schema";
import { eq } from "drizzle-orm";
import { PublicForm } from "@/components/form/PublicForm";

const Page = async ({ params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  const [form] = await db.select().from(forms).where(eq(forms.id, id)).limit(1);
  if (!form) {
    return (
      <div className="p-6">
        <div className="text-sm text-muted-foreground">Form not found.</div>
      </div>
    );
  }
  if (!(form as any).isPublished) {
    return (
      <div className="p-6">
        <div className="text-sm text-muted-foreground">
          This form is not published.
        </div>
      </div>
    );
  }
  return (
    <div className="p-6 max-w-2xl mx-auto space-y-3">
      <div className="text-xl font-semibold">{(form as any).name}</div>
      <div className="border rounded-md bg-card shadow-sm p-4">
        <PublicForm formId={(form as any).id} schema={(form as any).schema} />
      </div>
    </div>
  );
};

export default Page;
