"use client";

import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { submitFormResponse } from "@/app/form/[id]/actions";

type PublicFormProps = { formId: string; schema: any };

export const PublicForm = ({ formId, schema }: PublicFormProps) => {
  const router = useRouter();
  const { register, handleSubmit, formState } = useForm();
  const { errors } = formState as any;

  const fields: Array<any> = Array.isArray(schema?.fields) ? schema.fields : [];

  const onSubmit = async (data: any) => {
    const res = await submitFormResponse(formId, data);
    if (res?.ok) router.push(`/form/${formId}/thank-you`);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {fields.map((f, idx) => {
        const key = f.name ?? `field_${idx}`;
        if (f.type === "textarea") {
          return (
            <div key={key} className="grid gap-1">
              <label className="text-sm font-medium">{f.label ?? key}</label>
              <textarea
                className="border rounded-md px-3 py-2 bg-background"
                required={!!f.required}
                aria-required={!!f.required}
                {...register(key, { required: !!f.required })}
              />
              {errors?.[key] && (
                <div className="text-xs text-red-500">
                  This field is required
                </div>
              )}
            </div>
          );
        }
        if (f.type === "select" && Array.isArray(f.options)) {
          return (
            <div key={key} className="grid gap-1">
              <label className="text-sm font-medium">{f.label ?? key}</label>
              <select
                className="border rounded-md px-3 py-2 bg-background"
                required={!!f.required}
                aria-required={!!f.required}
                {...register(key, { required: !!f.required })}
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
              {errors?.[key] && (
                <div className="text-xs text-red-500">
                  This field is required
                </div>
              )}
            </div>
          );
        }
        return (
          <div key={key} className="grid gap-1">
            <label className="text-sm font-medium">{f.label ?? key}</label>
            <input
              className="border rounded-md px-3 py-2 bg-background"
              type={f.type ?? "text"}
              required={!!f.required}
              aria-required={!!f.required}
              {...register(key, { required: !!f.required })}
            />
            {errors?.[key] && (
              <div className="text-xs text-red-500">This field is required</div>
            )}
          </div>
        );
      })}
      {fields.length > 0 && (
        <button className="px-4 py-2 border rounded-md" type="submit">
          Submit
        </button>
      )}
    </form>
  );
};
