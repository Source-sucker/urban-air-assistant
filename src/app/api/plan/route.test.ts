import { describe, it, expect, vi, afterEach } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "./route";
import { istNow } from "@/lib/air/engine";

afterEach(() => vi.useRealTimers());

const pad = (n: number) => String(n).padStart(2, "0");

function meteoPayload() {
  const now = istNow();
  const times: string[] = [];
  const v25: number[] = [];
  const v10: number[] = [];
  for (let i = 0; i < 30; i++) {
    const d = new Date(now.getTime() + i * 3600000);
    times.push(`${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:00`);
    v25.push(i === 0 ? 300 : 100); // current hour at the peak
    v10.push(90);
  }
  return { current: { time: times[0], pm2_5: 300, pm10: 90 }, hourly: { time: times, pm2_5: v25, pm10: v10 } };
}

function post(body: unknown) {
  return new NextRequest("http://localhost/api/plan", {
    method: "POST",
    body: JSON.stringify(body),
    headers: { "content-type": "application/json" },
  });
}

describe("POST /api/plan", () => {
  it("plans shifts for the selected activities and filters unknown ids", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(meteoPayload()), { status: 200 })));
    const res = await POST(post({ city: "delhi", activities: ["jog", "school", "bogus-id"] }));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.source).toBe("open-meteo-live");
    expect(json.provenance).toContain("Open-Meteo");
    expect(json.plan.shifts.map((s: { id: string }) => s.id).sort()).toEqual(["jog", "school"]);
    expect(typeof json.plan.totalExposureMoved).toBe("number");
  });

  it("returns 503 with the live-feed error when the feed is unreachable", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("DNS fail"); }));
    const res = await POST(post({ city: "kanpur", activities: ["jog"] }));
    expect(res.status).toBe(503);
    const json = await res.json();
    expect(json.error).toBe("live feed unavailable");
  }, 10000);

  it("returns 500 on a malformed body instead of crashing", async () => {
    const res = await POST("this-is-not-json" as unknown as NextRequest);
    expect(res.status).toBe(500);
    const json = await res.json();
    expect(json.error).toBe("plan failed");
  });
});
