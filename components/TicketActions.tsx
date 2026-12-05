"use client";

import { useState } from "react";
import { Check, Copy, Printer } from "lucide-react";

export function TicketActions({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  return (
    <div className="print-hide flex flex-wrap gap-2">
      <button
        type="button"
        onClick={() => window.print()}
        className="btn-primary px-5 py-2.5 text-[12px]"
      >
        <Printer size={14} /> Print / Save PDF
      </button>
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(code);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          } catch {
            setCopied(false);
          }
        }}
        className="btn-ghost px-5 py-2.5 text-[12px]"
      >
        {copied ? <Check size={14} /> : <Copy size={14} />}
        {copied ? "Copied" : "Copy booking code"}
      </button>
    </div>
  );
}
