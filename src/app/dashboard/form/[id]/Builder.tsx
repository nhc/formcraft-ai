"use client";

import { useCompletion } from "@ai-sdk/react";
import {
  Conversation,
  ConversationContent,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent } from "@/components/ai-elements/message";
import { useMemo, useState, useTransition, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Preview } from "./Preview";
import { saveFormSchema } from "./actions";
import { strictFormSchema } from "@/lib/form-schema";

type BuilderProps = { formId: string };

export const Builder = ({ formId }: BuilderProps) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    completion,
    input,
    setInput,
    handleInputChange,
    complete,
    isLoading,
  } = useCompletion({ api: "/api/ai/form-builder", streamProtocol: "text" });

  const parsedResult = useMemo(() => {
    const text = (completion || "").trim();
    if (!text)
      return {
        schema: null as any,
        followUps: [] as any[],
        humanisedDescription: "",
        ok: false,
      };
    try {
      const parsed = strictFormSchema.safeParse(JSON.parse(text));
      if (parsed.success)
        return {
          schema: parsed.data.schema,
          followUps: parsed.data.followUps ?? [],
          humanisedDescription: parsed.data.humanisedDescription ?? "",
          ok: true,
        };
    } catch {}
    try {
      const start = text.indexOf("{");
      const end = text.lastIndexOf("}");
      if (start !== -1 && end !== -1 && end > start) {
        const json = text.slice(start, end + 1);
        const obj = JSON.parse(json);
        if (obj && obj.schema && Array.isArray(obj.schema.fields)) {
          return {
            schema: obj.schema,
            followUps: obj.followUps ?? [],
            humanisedDescription: obj.humanisedDescription ?? "",
            ok: true,
          };
        }
      }
    } catch {}
    return {
      schema: null as any,
      followUps: [] as any[],
      humanisedDescription: "",
      ok: false,
    };
  }, [completion]);

  const [formName, setFormName] = useState("");
  const [nameError, setNameError] = useState("");
  type Role = "user" | "assistant";
  const [chat, setChat] = useState<Array<{ role: Role; content: string }>>([]);
  const [isPending, startTransition] = useTransition();
  const [showEditModal, setShowEditModal] = useState(false);

  useEffect(() => {
    const isEdit = searchParams.get("edit");
    if (isEdit === "true") setShowEditModal(true);
  }, [searchParams]);

  const extractHumanisedDescription = (text: string) => {
    const t = (text || "").trim();
    if (!t) return "";
    try {
      const parsed = JSON.parse(t);
      if (parsed && typeof parsed.humanisedDescription === "string") {
        return parsed.humanisedDescription;
      }
    } catch {}
    try {
      const start = t.indexOf("{");
      const end = t.lastIndexOf("}");
      if (start !== -1 && end !== -1 && end > start) {
        const json = t.slice(start, end + 1);
        const obj = JSON.parse(json);
        if (obj && typeof obj.humanisedDescription === "string") {
          return obj.humanisedDescription;
        }
      }
    } catch {}
    return "";
  };

  const extractFollowUpsText = (text: string) => {
    const t = (text || "").trim();
    if (!t) return "";
    const format = (arr: any[]) => {
      const lines: string[] = [];
      arr.forEach((fu: any) => {
        if (!fu?.question) return;
        const options = Array.isArray(fu?.options)
          ? fu.options.map((opt: any) =>
              typeof opt === "string"
                ? opt
                : (opt?.label ?? String(opt?.value ?? ""))
            )
          : [];
        const q = `Q: ${fu.question}`;
        const o = options.length ? `\nOptions: ${options.join(", ")}` : "";
        lines.push(q + o);
      });
      return lines.join("\n\n");
    };
    try {
      const parsed = JSON.parse(t);
      if (Array.isArray(parsed?.followUps) && parsed.followUps.length > 0) {
        return format(parsed.followUps);
      }
    } catch {}
    try {
      const start = t.indexOf("{");
      const end = t.lastIndexOf("}");
      if (start !== -1 && end !== -1 && end > start) {
        const json = t.slice(start, end + 1);
        const obj = JSON.parse(json);
        if (Array.isArray(obj?.followUps) && obj.followUps.length > 0) {
          return format(obj.followUps);
        }
      }
    } catch {}
    return "";
  };

  const handleSave = () => {
    if (!parsedResult.schema) return;
    if (!formName.trim()) {
      setNameError("Please enter a form name.");
      return;
    }
    startTransition(async () => {
      await saveFormSchema(formId, formName, parsedResult.schema);
      router.push("/dashboard");
    });
  };

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!input) return;
    const prompt = input;
    const nextChat: Array<{ role: Role; content: string }> = [
      ...chat,
      { role: "user" as Role, content: prompt },
    ];
    setChat(nextChat);
    setInput("");
    complete(prompt, { body: { messages: nextChat } }).then((res) => {
      const raw = res || completion || "";
      const follow = extractFollowUpsText(raw);
      const display = follow || extractHumanisedDescription(raw);
      setChat((prev) => [...prev, { role: "assistant", content: display }]);
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="rounded-md h-[50vh] flex flex-col bg-muted/30 p-2 border">
        <Conversation className="flex-1">
          <ConversationContent>
            <div className="space-y-2">
              {chat.map((m, i) => (
                <Message key={i} from={m.role}>
                  <MessageContent>
                    <span className="whitespace-pre-wrap break-words">
                      {m.content}
                    </span>
                  </MessageContent>
                </Message>
              ))}
              {isLoading && (
                <Message from={"assistant"}>
                  <MessageContent>
                    <span className="whitespace-pre-wrap break-words">...</span>
                  </MessageContent>
                </Message>
              )}
            </div>
          </ConversationContent>
        </Conversation>
        <form
          onSubmit={handleFormSubmit}
          className="border-t p-2 flex gap-2 items-center"
        >
          <textarea
            value={input}
            onChange={handleInputChange}
            placeholder="Describe your form..."
            className="flex-1 px-3 py-2 border rounded-md"
          />
          <button
            type="submit"
            disabled={isLoading}
            className="px-4 py-2 border rounded-md cursor-pointer bg-blue-500 text-white font-semibold max-h-fit"
          >
            Send
          </button>
        </form>
      </div>
      <div className="rounded-md p-3 bg-muted/30 space-y-3 flex flex-col justify-between border">
        {showEditModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div
              className="absolute inset-0 bg-black/50"
              onClick={() => setShowEditModal(false)}
            />
            <div className="relative z-10 w-[90%] max-w-sm rounded-lg border bg-card p-4 shadow-lg">
              <div className="text-lg font-semibold mb-2">Edit disabled</div>
              <div className="text-sm text-muted-foreground mb-4">
                Edit functionality is disabled for this demo.
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setShowEditModal(false);
                    router.push("/dashboard");
                  }}
                  className="px-3 py-1.5 border rounded-md"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
        <div className="grid gap-2">
          <label className="text-sm font-medium">Form name</label>
          <input
            className="px-3 py-2 border rounded-md"
            value={formName}
            onChange={(e) => {
              setFormName(e.target.value);
              if (nameError) setNameError("");
            }}
            placeholder="Untitled Form"
          />
          {nameError && <div className="text-red-500 text-sm">{nameError}</div>}
        </div>
        <div className="flex-1">
          <div className="font-semibold mt-3 mb-2">Live Preview</div>
          <div className="border rounded-md bg-card shadow-sm p-4">
            {Array.isArray(parsedResult.followUps) &&
            parsedResult.followUps.length > 0 ? (
              <div className="text-sm text-muted-foreground">
                Answer the follow-up questions to continue.
              </div>
            ) : !parsedResult.schema && !isLoading ? (
              <div className="text-sm text-muted-foreground">
                No schema yet. Ask AI to create fields.
              </div>
            ) : (
              <Preview schema={parsedResult.schema} />
            )}
            {completion && !parsedResult.ok && (
              <div className="mt-3 animate-pulse space-y-2">
                <div className="h-4 bg-muted rounded" />
                <div className="h-4 bg-muted rounded w-5/6" />
                <div className="h-8 bg-muted rounded" />
              </div>
            )}
          </div>
        </div>
        <div className="pt-2 flex justify-end">
          <button
            disabled={!parsedResult.schema || isPending}
            onClick={handleSave}
            className="px-4 py-2 border rounded-md bg-blue-500 font-semibold text-white"
          >
            {isPending ? "Saving..." : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
};
