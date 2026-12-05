import { NextResponse } from "next/server";
import { getCurrentUser, isAdminEmail } from "@/lib/auth";
import { checkInBooking } from "@/lib/db";
import { isSameOrigin } from "@/lib/request";
import { ticketCodeFromScan } from "@/lib/ticket";

export const dynamic = "force-dynamic";

interface CheckInBody {
  code?: unknown;
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Cross-site request blocked." }, { status: 403 });
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  }
  if (!isAdminEmail(user.email)) {
    return NextResponse.json({ error: "Not authorised." }, { status: 403 });
  }

  let body: CheckInBody;
  try {
    body = (await request.json()) as CheckInBody;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const raw = typeof body.code === "string" ? body.code.trim() : "";
  if (!raw) {
    return NextResponse.json(
      { error: "Enter a booking code." },
      { status: 400 },
    );
  }

  // Accept a signed QR payload, a legacy QR payload, or a typed booking code.
  const code = ticketCodeFromScan(raw);
  if (!code) {
    return NextResponse.json(
      { error: "This ticket could not be verified. Reject it at the gate." },
      { status: 422 },
    );
  }

  const result = await checkInBooking(code, user.email);
  if ("error" in result) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status },
    );
  }

  return NextResponse.json({ booking: result.booking });
}
