import { NextRequest, NextResponse } from "next/server";
import { computeSwaps } from "@/lib/air/engine";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      commute?: string;
      heating?: string;
      waste?: string;
    };
    const selections: Record<string, string> = {};
    if (body.commute) selections.commute = body.commute;
    if (body.heating) selections.heating = body.heating;
    if (body.waste) selections.waste = body.waste;
    const { results, totals } = computeSwaps(selections);
    return NextResponse.json({ results, totals });
  } catch (e) {
    return NextResponse.json({ error: "swaps failed", detail: String(e) }, { status: 500 });
  }
}
