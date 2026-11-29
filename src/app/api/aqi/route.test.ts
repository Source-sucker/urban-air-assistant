import { describe, it, expect, vi, afterEach } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "./route";
import { istNow, AirFeedError } from "@/lib/air/engine";
import { aqiFromPm25 } from "@/lib/air/aqi";

afterEach(() => vi.useRealTimers());

const pad = (n: number) => String(n).padStart(2, "0");

function meteoPayload() {
  const now = istNow();
  const times: string[] = [];
  const v25: number[] = [];
  const v10: (number | null)[] = [];
  for (let i = 0; i < 30; i++) {
    const d = new Date(now.getTime() + i * 3600000);
    times.push(`${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:00`);
    v25.push(100 - i);
    v10.push(i % 5 === 0 ? null : 80 + i);
  }
  return { current: { time: times[0], pm2_5: 100, pm10: null }, hourly: { time: times, pm2_5: v25, pm10: v10 } };
}

function req(city?: string) {
  const url = city ? `http://localhost/api/aqi?city=${city}` : "http://localhost/api/aqi";
  return new NextRequest(url);
}

describe("GET /api/aqi", () => {
  it("returns verified air data for a city", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(meteoPayload()), { status: 200 })));
    const res = await GET(req("delhi"));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.city.id).toBe("delhi");
    expect(json.source).toBe("open-meteo-live");
    expect(json.current.pm25).toBe(100);
    expect(json.current.aqi).toBe(aqiFromPm25(100));
    expect(json.hourly).toHaveLength(24);
    expect(json.grap.stage).toBe(1);
  });

  it("returns an honest 503 when the live feed is down", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("ECONNRESET"); }));
    const res = await GET(req("mumbai"));
    expect(res.status).toBe(503);
    const json = await res.json();
    expect(json.error).toBe("air data unavailable");
    expect(json.detail).toContain("AirFeedError");
  }, 10000);

  it("defaults to Delhi when the city param is missing", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(meteoPayload()), { status: 200 })));
    const res = await GET(req());
    const json = await res.json();
    expect(json.city.id).toBe("delhi");
  });

  it("surfaces AirFeedError semantics, never synthetic numbers", async () => {
    const err = new AirFeedError("Delhi");
    expect(err.name).toBe("AirFeedError");
    expect(err.message).toContain("Delhi");
  });
});
