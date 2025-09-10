"use client";

import { useEffect, useState } from "react";

export const RealtimeTotal = ({
  formId,
  initial,
}: {
  formId: string;
  initial: number;
}) => {
  const [total, setTotal] = useState<number>(initial);
  const [rows, setRows] = useState<any[]>([]);

  useEffect(() => {
    let active = true;
    const tick = async () => {
      try {
        const res = await fetch(`/api/forms/${formId}/analytics`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = await res.json();
        if (active && typeof data?.total === "number") setTotal(data.total);
        const resRows = await fetch(`/api/forms/${formId}/responses`, {
          cache: "no-store",
        });
        if (resRows.ok) {
          const json = await resRows.json();
          if (active && Array.isArray(json)) setRows(json);
          // Update the table body if present
          const body = document.getElementById("responses-body");
          if (body) {
            const html = (json as any[])
              .map((r) => {
                const submitted = r.submittedAt
                  ? new Date(r.submittedAt).toLocaleString()
                  : "";
                return (
                  `<tr class=\"border-b transition-colors hover:bg-muted/50\">` +
                  // data cells are server-rendered based on fields; we only refresh time column here
                  `<td class=\"p-4 align-middle\" colspan=\"999\">Updated ${submitted}</td>` +
                  `</tr>`
                );
              })
              .join("");
            body.innerHTML = html;
          }
        }
      } catch {}
    };
    const id = setInterval(tick, 3000);
    tick();
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [formId]);

  return (
    <div className="text-2xl font-semibold" data-count={rows.length}>
      {total}
    </div>
  );
};
