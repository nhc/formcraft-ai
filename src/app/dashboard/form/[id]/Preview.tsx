"use client";

import { useForm } from "react-hook-form";

type PreviewProps = { schema: any };

export const Preview = ({ schema }: PreviewProps) => {
  const { register, handleSubmit } = useForm();

  const fields: Array<any> = Array.isArray(schema?.fields) ? schema.fields : [];

  const onSubmit = (data: any) => {
    console.log("preview submit", data);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
      {fields.length === 0 && (
        <div className="text-sm text-muted-foreground">
          No fields to render yet.
        </div>
      )}
      {fields.map((f, idx) => {
        const key = f.name ?? `field_${idx}`;
        if (f.type === "textarea") {
          return (
            <div key={key} className="grid gap-1">
              <label className="text-sm font-medium">{f.label ?? key}</label>
              <textarea
                className="border rounded-md px-3 py-2 bg-background"
                {...register(key)}
              />
            </div>
          );
        }
        if (f.type === "select" && Array.isArray(f.options)) {
          return (
            <div key={key} className="grid gap-1">
              <label className="text-sm font-medium">{f.label ?? key}</label>
              <select
                className="border rounded-md px-3 py-2 bg-background"
                {...register(key)}
              >
                {f.options.map((opt: any, i: number) => {
                  const raw = opt?.value ?? opt;
                  const value =
                    typeof raw === "number" ? String(raw) : String(raw ?? "");
                  const label = opt?.label ?? value;
                  return (
                    <option key={i} value={value}>
                      {label}
                    </option>
                  );
                })}
              </select>
            </div>
          );
        }
        return (
          <div key={key} className="grid gap-1">
            <label className="text-sm font-medium">{f.label ?? key}</label>
            <input
              className="border rounded-md px-3 py-2 bg-background"
              type={f.type ?? "text"}
              {...register(key)}
            />
          </div>
        );
      })}
      {fields.length > 0 && (
        <button className="px-4 py-2 border rounded-md" type="submit">
          Submit (Preview)
        </button>
      )}
    </form>
  );
};
