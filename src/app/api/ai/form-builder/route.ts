import { NextRequest } from "next/server";
import { streamText } from "ai";
import { openai } from "@ai-sdk/openai";

export const runtime = "edge";

export const POST = async (req: NextRequest) => {
  const body = await req.json();
  const prompt: string | undefined = body?.prompt;
  const messages = Array.isArray(body?.messages)
    ? body.messages
    : prompt
      ? [{ role: "user", content: prompt }]
      : [];

  const result = await streamText({
    model: openai("gpt-4"),
    messages,
    system: [
      "You are a form-building assistant.",
      "Respond ONLY with strict JSON. No prose.",
      "Shape: { schema: { name?: string, description?: string, fields: Array<{ name, label, type, required?, placeholder?, options?, min?, max?, pattern? }>}, followUps?: Array<{ question: string, options?: Array<string | { label: string, value: string | number }> }>, humanisedDescription?: string }",
      "Field types allowed: text,email,number,textarea,select,radio,checkbox,date,tel,url.",
      "Use kebab-case or camelCase for field names; must start with a letter.",
      "When user input is ambiguous or missing constraints (e.g. rating could be 1-5 or 1-10), populate followUps with clear, concise questions and suggested options if applicable. When fully specified, you may omit followUps.",
      "Include a concise humanisedDescription explaining the current form in natural language when helpful; keep it under 80 words. Include the field names in the description.",
      "If a field has a fixed set of options or an obvious finite numeric range (e.g., 1-5, 1-10, age, gender, etc.), USE type 'select' and provide explicit options. Do NOT use open text, number, or textarea inputs in these cases.",
    ].join(" "),
  });

  return result.toTextStreamResponse();
};
