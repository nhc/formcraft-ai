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
      } catch {}
    };
    const id = setInterval(tick, 3000);
    tick();
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [formId]);

  return <div className="text-2xl font-semibold">{total}</div>;
};
