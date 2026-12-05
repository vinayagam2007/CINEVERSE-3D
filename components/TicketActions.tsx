"use client";

import { useState } from "react";
import { Check, CalendarPlus, Copy, Printer } from "lucide-react";

export function TicketActions({
  code,
  bookingId,
}: {
  code: string;
  bookingId: string;
}) {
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
      <a
        href={`/api/ticket/${bookingId}/ics`}
        download={`cineverse-${code}.ics`}
        className="btn-ghost px-5 py-2.5 text-[12px]"
      >
        <CalendarPlus size={14} /> Add to calendar
      </a>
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
