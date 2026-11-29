import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "./route";

function post(body: unknown) {
  return new NextRequest("http://localhost/api/swaps", {
    method: "POST",
    body: JSON.stringify(body),
    headers: { "content-type": "application/json" },
  });
}

describe("POST /api/swaps", () => {
  it("returns zero impact at the baseline", async () => {
    const res = await POST(post({}));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.results).toHaveLength(3);
    expect(json.totals).toEqual({ co2Kg: 0, pmGrams: 0, rupees: 0, scooterKm: 0, cigarettes: 0 });
  });

  it("computes weekly savings for a full clean set of swaps", async () => {
    const res = await POST(post({ commute: "cycle", heating: "layers", waste: "municipal" }));
    const json = await res.json();
    expect(json.totals.co2Kg).toBe(20.2);
    expect(json.totals.rupees).toBe(240);
    expect(json.totals.cigarettes).toBe(3563);
    for (const r of json.results) expect(r.translation).toBeTruthy();
  });

  it("clamps negative savings when a worse option is picked", async () => {
    const res = await POST(post({ commute: "car" }));
    const json = await res.json();
    const commute = json.results.find((r: { category: string }) => r.category === "commute");
    expect(commute.co2KgAvoided).toBe(0);
  });
});
