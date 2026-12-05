import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getRewardsForUser } from "@/lib/db";
import { MIN_REDEEM_POINTS, POINT_VALUE_INR } from "@/lib/rewards";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to view rewards." },
      { status: 401 },
    );
  }

  const summary = await getRewardsForUser(user.id);
  return NextResponse.json(
    {
      ...summary,
      pointValueInr: POINT_VALUE_INR,
      minRedeemPoints: MIN_REDEEM_POINTS,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
