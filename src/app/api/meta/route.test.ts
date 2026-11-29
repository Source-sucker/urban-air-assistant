import { describe, it, expect } from "vitest";
import { GET } from "./route";
import { CITIES } from "@/lib/air/cities";
import { ACTIVITY_DEFS, SWAP_CATEGORIES } from "@/lib/air/engine";

describe("GET /api/meta", () => {
  it("serves every catalog the UI renders from the single backend source of truth", async () => {
    const res = await GET();
    expect(res.status).toBe(200);
    const json = await res.json();

    expect(json.cities).toHaveLength(CITIES.length);
    expect(json.cities[0]).toEqual({ id: "delhi", name: "Delhi", region: "NCR" });
    // Coordinates must stay server-side only
    expect(json.cities[0].lat).toBeUndefined();
    expect(json.cities[0].lon).toBeUndefined();

    expect(json.activities).toHaveLength(ACTIVITY_DEFS.length);
    expect(json.activities.map((a: { id: string }) => a.id)).toEqual(ACTIVITY_DEFS.map((d) => d.id));

    expect(json.swapCategories).toHaveLength(SWAP_CATEGORIES.length);
    for (const cat of json.swapCategories) {
      expect(cat.options.length).toBeGreaterThan(1);
      expect(cat.baselineId).toBeDefined();
      // No emission numbers leak to the client catalog — they come from computeSwaps
      expect(cat.options[0].co2KgPerWeek).toBeUndefined();
    }
  });
});
