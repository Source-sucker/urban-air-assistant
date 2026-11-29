import { describe, it, expect, vi, afterEach } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "./route";

afterEach(() => vi.unstubAllEnvs());

function post(body: unknown) {
  return new NextRequest("http://localhost/api/explain", {
    method: "POST",
    body: JSON.stringify(body),
    headers: { "content-type": "application/json" },
  });
}

const PAYLOAD = {
  current: { pm25: 145, aqi: 250, bandLabel: "Poor" },
  grap: { summary: "GRAP I is active" },
  cleanest: { hourLabel: "14:00", pm25: 60 },
};

describe("POST /api/explain", () => {
  it("narrates from the verified payload with the deterministic narrator (no key)", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    const res = await POST(post({ topic: "air", payload: PAYLOAD }));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.model).toBe("template-fallback");
    expect(json.text).toContain("Poor");
    expect(json.text).toContain("145");
    expect(json.text).not.toContain("999");
  });

  it("coerces unknown topics to the safe default", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    const res = await POST(post({ topic: "<script>alert(1)</script>", payload: PAYLOAD }));
    const json = await res.json();
    expect(json.model).toBe("template-fallback"); // treated as "air", answered anyway
  });

  it("returns 500 on a malformed body", async () => {
    const res = await POST("nope" as unknown as NextRequest);
    expect(res.status).toBe(500);
    const json = await res.json();
    expect(json.error).toBe("explain failed");
  });
});
