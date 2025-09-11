import { evalite, createScorer } from "evalite";
import { openai } from "@ai-sdk/openai";
import { streamText, type ModelMessage } from "ai";

// Using AI SDK directly with tracing per Evalite docs

// Lightweight concurrency limiter to avoid API rate limits while preventing long per-test waits
const MAX_CONCURRENCY = Number(process.env.EVAL_CONCURRENCY ?? 4);
let active = 0;
const waitQueue: Array<() => void> = [];

const acquire = async () => {
  if (active < MAX_CONCURRENCY) {
    active += 1;
    return;
  }
  await new Promise<void>((resolve) => waitQueue.push(resolve));
  active += 1;
};

const release = () => {
  active = Math.max(0, active - 1);
  const next = waitQueue.shift();
  if (next) next();
};

const withStagger = async <T>(fn: () => Promise<T>): Promise<T> => {
  await acquire();
  try {
    return await fn();
  } finally {
    release();
  }
};

// Generate 20 diverse prompts covering ambiguity, explicit specs, and variants
const prompts: string[] = [
  "Create a customer feedback form with rating, comments, and contact info",
  "Build an RSVP form for an event with name, email, number of guests (1-5)",
  "Job application form with full name, email, portfolio URL, years of experience (0-40)",
  "Bug report form with title, severity (low/medium/high), steps to reproduce",
  "Support ticket form with category (billing, technical, other), description, email",
  "Newsletter signup with first name, last name, email",
  "E-commerce product review with stars (1-5), title, review text",
  "Restaurant booking with name, phone, date, party size (1-10)",
  "Contact form with name, email, subject (sales/support), message",
  "Event feedback with session rating (1-10), speaker rating (1-10), comments",
  "Survey: age (18-99), favorite color (red/green/blue), feedback",
  "Demo request with company, email, headcount (1-5000), notes",
  "Waitlist form: email, referrer (twitter/linkedIn/other)",
  "Healthcare intake: name, date of birth, phone, symptoms",
  "Course signup: name, email, course selection (A/B/C)",
  "Contest entry: name, email, website URL",
  "SaaS onboarding: company, team size (1-1000), use case (marketing/eng/other)",
  "Travel inquiry: destination, start date, end date, budget (100-10000)",
  "Property viewing request: name, email, preferred date",
  "Customer satisfaction: NPS (0-10), comments, email",
];

// Expected minimal checks helpers
const hasValidSchema = (obj: any): boolean => {
  if (!obj || !obj.schema) return false;
  const s = obj.schema;
  if (!Array.isArray(s.fields) || s.fields.length === 0) return false;
  return s.fields.every((f: any) => f && f.name && f.label && f.type);
};

const mayHaveFollowUps = (obj: any): boolean => {
  if (!obj) return false;
  if (!obj.followUps) return false;
  if (!Array.isArray(obj.followUps)) return false;
  // followUps can be empty or present; when ambiguous prompts are used, expect non-empty sometimes
  return obj.followUps.every((q: any) => q && typeof q.question === "string");
};

const hasHumanisedDescription = (obj: any): boolean => {
  if (!obj) return false;
  const d = obj.humanisedDescription;
  return typeof d === "string" && d.length > 0 && d.length <= 400;
};

// We'll create one eval per prompt for clearer terminal output and reports

// Structural scorer using createScorer (typed, no expected value)
const StructuralScorer = createScorer<ModelMessage[], string>({
  name: "Form JSON structure",
  description: "Validates schema",
  scorer: ({ input, output }) => {
    let obj: any = {};
    try {
      obj = JSON.parse(output);
    } catch {}

    const schemaOk = hasValidSchema(obj);

    return schemaOk ? 1 : 0;
  },
});

for (const prompt of prompts) {
  const title = `AI Form Builder - Schema: ${prompt.slice(0, 60)}${
    prompt.length > 60 ? "…" : ""
  }`;
  evalite<ModelMessage[], string>(title, {
    data: async () => [
      {
        input: [{ role: "user", content: prompt }],
      },
    ],
    task: async (messages) =>
      withStagger(async () => {
        const result = await streamText({
          model: openai("gpt-4o-mini"),
          messages,
          system: [
            "You are a form-building assistant.",
            "Respond ONLY with strict JSON. No prose.",
            "Shape: { schema: { name?: string, description?: string, fields: Array<{ name, label, type, required?, placeholder?, options?, min?, max?, pattern? }>}, followUps?: Array<{ question: string, options?: Array<string | { label: string, value: string | number }> }>, humanisedDescription?: string }",
            "Field types allowed: text,email,number,textarea,select,radio,checkbox,date,tel,url.",
            "Use kebab-case or camelCase for field names; must start with a letter.",
            "When user input is ambiguous or missing constraints (e.g. rating could be 1-5 or 1-10), populate followUps with clear, concise questions and suggested options if applicable. When fully specified, you may omit followUps.",
            "Include a concise humanisedDescription explaining the current form in natural language when helpful; keep it under 80 words. Include the field names in the description.",
            "If a field has a fixed set of options or an obvious finite numeric range (e.g., 1-5, 1-10), USE type 'select' and provide explicit options. Do NOT use open text, number, or textarea inputs in these cases.",
          ].join(" "),
        });
        return await result.text;
      }),
    scorers: [StructuralScorer],
  });
}
