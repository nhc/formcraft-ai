import { z } from "zod";

export const formOptionSchema = z.object({
  label: z.string().min(1),
  value: z.union([z.string().min(1), z.number()]),
});

const followUpSchema = z.object({
  question: z.string().min(1),
  options: z.array(z.union([z.string().min(1), formOptionSchema])).optional(),
});

export const formFieldSchema = z.object({
  id: z.string().min(1).optional(),
  name: z
    .string()
    .min(1)
    .regex(/^[a-zA-Z][a-zA-Z0-9_\-]*$/, "invalid field name"),
  label: z.string().min(1),
  type: z.enum([
    "text",
    "email",
    "number",
    "textarea",
    "select",
    "radio",
    "checkbox",
    "date",
    "tel",
    "url",
  ]),
  placeholder: z.string().optional(),
  required: z.boolean().optional().default(false),
  options: z.array(formOptionSchema).optional(),
  min: z.number().optional(),
  max: z.number().optional(),
  pattern: z.string().optional(),
});

export const strictFormSchema = z.object({
  schema: z.object({
    name: z.string().min(1).optional(),
    description: z.string().optional(),
    fields: z.array(formFieldSchema).min(1),
  }),
  followUps: z.array(followUpSchema).optional(),
  humanisedDescription: z.string().optional(),
});

export type StrictForm = z.infer<typeof strictFormSchema>;
