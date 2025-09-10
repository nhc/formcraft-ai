"use client";

import { useState } from "react";
import { CopyIcon } from "lucide-react";

type CopyButtonProps = {
  text: string;
  disabled?: boolean;
};

export const CopyButton = ({ text, disabled }: CopyButtonProps) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (disabled) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {}
  };

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={handleCopy}
      className="px-3 py-1 border rounded-md disabled:opacity-50 flex items-center gap-2"
    >
      {copied ? "Copied" : "Copy link"}{" "}
      {!copied && <CopyIcon className="w-4 h-4" />}
    </button>
  );
};
