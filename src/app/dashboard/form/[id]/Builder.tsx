"use client";

import { useCompletion } from "@ai-sdk/react";
import {
  Conversation,
  ConversationContent,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent } from "@/components/ai-elements/message";
import { useMemo, useState, useTransition } from "react";
import { Preview } from "./Preview";
import { saveFormSchema } from "./actions";
import { strictFormSchema } from "@/lib/form-schema";

type BuilderProps = { formId: string };

export const Builder = ({ formId }: BuilderProps) => {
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
  type Role = "user" | "assistant";
  const [chat, setChat] = useState<Array<{ role: Role; content: string }>>([]);
  const [isPending, startTransition] = useTransition();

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
    startTransition(async () => {
      await saveFormSchema(
        formId,
        formName || "Untitled Form",
        parsedResult.schema
      );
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

  const handleSelectFollowUp = (question: string, option: any) => {
    const label =
      typeof option === "string"
        ? option
        : (option?.label ?? String(option?.value ?? ""));
    const value =
      typeof option === "string"
        ? option
        : (option?.value ?? option?.label ?? "");
    const userReply = `${question}: ${label}`;
    const nextChat: Array<{ role: Role; content: string }> = [
      ...chat,
      { role: "user" as Role, content: userReply },
    ];
    setChat(nextChat);
    complete(userReply, { body: { messages: nextChat } }).then((res) => {
      const raw = res || completion || "";
      const follow = extractFollowUpsText(raw);
      const display = follow || extractHumanisedDescription(raw);
      setChat((prev) => [...prev, { role: "assistant", content: display }]);
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="rounded-md h-[50vh] flex flex-col bg-muted/30 p-2">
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
            </div>
          </ConversationContent>
        </Conversation>
        <form onSubmit={handleFormSubmit} className="border-t p-2 flex gap-2 ">
          <textarea
            value={input}
            onChange={handleInputChange}
            placeholder="Describe your form..."
            className="flex-1 px-3 py-2 border rounded-md"
          />
          <button
            type="submit"
            disabled={isLoading}
            className="px-4 py-2 border rounded-md cursor-pointer bg-blue-500 text-primary-foreground font-semibold"
          >
            Send
          </button>
        </form>
      </div>
      <div className="rounded-md p-3 bg-muted/30 space-y-3">
        <div className="grid gap-2">
          <label className="text-sm font-medium">Form name</label>
          <input
            className="px-3 py-2 border rounded-md"
            value={formName}
            onChange={(e) => setFormName(e.target.value)}
            placeholder="Untitled Form"
          />
        </div>
        <div className="font-semibold mt-3 mb-2">Live Preview</div>
        <div className="border rounded-md bg-card shadow-sm p-4">
          {!parsedResult.schema ? (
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

        {Array.isArray(parsedResult.followUps) &&
          parsedResult.followUps.length > 0 && (
            <div className="border rounded-md bg-card shadow-sm p-4 space-y-3">
              <div className="text-sm font-medium">Follow-up questions</div>
              {parsedResult.followUps.map((fu: any, i: number) => (
                <div key={i} className="space-y-2">
                  <div className="text-sm">{fu?.question}</div>
                  {Array.isArray(fu?.options) && fu.options.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {fu.options.map((opt: any, j: number) => {
                        const label =
                          typeof opt === "string"
                            ? opt
                            : (opt?.label ?? String(opt?.value ?? ""));
                        return (
                          <button
                            key={j}
                            type="button"
                            className="px-3 py-1.5 border rounded-md text-sm"
                            onClick={() =>
                              handleSelectFollowUp(fu.question, opt)
                            }
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        <div className="pt-2">
          <button
            disabled={!parsedResult.schema || isPending}
            onClick={handleSave}
            className="px-4 py-2 border rounded-md"
          >
            {isPending ? "Saving..." : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
};
