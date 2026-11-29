import { NextResponse } from "next/server";
import { CITIES } from "@/lib/air/cities";
import { ACTIVITY_DEFS, SWAP_CATEGORIES } from "@/lib/air/engine";

// Single backend source of truth for every catalog the UI renders:
// cities, planner activity definitions and the swap option matrix.
// The client never bundles or hardcodes these — it fetches this route.

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    cities: CITIES.map(({ id, name, region }) => ({ id, name, region })),
    activities: ACTIVITY_DEFS.map(({ id, label, icon, defaultHour }) => ({
      id,
      label,
      icon,
      defaultHour,
    })),
    swapCategories: SWAP_CATEGORIES.map((cat) => ({
      id: cat.id,
      label: cat.label,
      baselineId: cat.baselineId,
      options: cat.options.map(({ id, label, desc }) => ({ id, label, desc })),
    })),
  });
}
