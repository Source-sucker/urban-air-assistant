import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "./route";

function post(body: unknown) {
  return new NextRequest("http://localhost/api/indoor", {
    method: "POST",
    body: JSON.stringify(body),
    headers: { "content-type": "application/json" },
  });
}

describe("POST /api/indoor", () => {
  it("ranks hacks with sane defaults for an empty body", async () => {
    const res = await POST(post({}));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.homeType).toBe("apartment");
    expect(json.roomSqft).toBe(120);
    expect(json.budgetInr).toBe(3000);
    expect(json.hacks).toHaveLength(10);
    expect(json.hacks[0].rank).toBe(1);
    expect(json.hacks[json.hacks.length - 1].rank).toBe(0); // myth last
  });

  it("clamps out-of-range inputs instead of trusting the client", async () => {
    const res = await POST(post({ homeType: "castle", roomSqft: 100000, budgetInr: 999999 }));
    const json = await res.json();
    expect(json.homeType).toBe("apartment"); // invalid enum -> default
    expect(json.roomSqft).toBe(400); // max clamp
    expect(json.budgetInr).toBe(30000); // max clamp
    expect(json.roomFactor).toBe(2.2);
  });

  it("respects a chosen home type", async () => {
    const res = await POST(post({ homeType: "independent", roomSqft: 120, budgetInr: 20000 }));
    const json = await res.json();
    expect(json.homeType).toBe("independent");
    const purifier = json.hacks.find((h: { id: string }) => h.id === "purifier");
    expect(purifier.affordable).toBe(true); // 12,000 <= 20,000 budget
  });
});
