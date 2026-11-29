import { describe, it, expect, vi, afterEach } from "vitest";
import {
  istNow,
  istHourLabel,
  istStamp,
  getAirData,
  AirFeedError,
  planDay,
  rankIndoorHacks,
  computeSwaps,
  ACTIVITY_DEFS,
  SWAP_CATEGORIES,
  type HourPoint,
} from "./engine";
import { aqiFromPm25 } from "./aqi";

afterEach(() => vi.useRealTimers());

// ---------------------------------------------------------------------------
// IST helpers
// ---------------------------------------------------------------------------

describe("IST time helpers", () => {
  it("labels hours and stamps minutes in IST", () => {
    const d = new Date(Date.UTC(2026, 11, 5, 7, 5));
    expect(istHourLabel(d)).toBe("07:00");
    expect(istStamp(d)).toBe("07:05 IST");
  });

  it("istNow is shifted into the IST wall clock", () => {
    const now = istNow();
    // IST = UTC+5:30, so the shifted minute-of-day must satisfy
    // (istMinutes - utcMinutes) mod 1440 === 330
    const utc = new Date();
    const diff = (now.getUTCHours() * 60 + now.getUTCMinutes() - (utc.getUTCHours() * 60 + utc.getUTCMinutes()) + 1440) % 1440;
    expect(diff).toBe(330);
  });
});

// ---------------------------------------------------------------------------
// Live feed plumbing
// ---------------------------------------------------------------------------

const pad = (n: number) => String(n).padStart(2, "0");
const isoKey = (d: Date) =>
  `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;

function buildSeries(p25: (i: number) => number, hours = 30) {
  const now = istNow();
  const times: string[] = [];
  const v25: number[] = [];
  const v10: (number | null)[] = [];
  for (let i = 0; i < hours; i++) {
    const d = new Date(now.getTime() + i * 3600000);
    times.push(`${isoKey(d)}T${pad(d.getUTCHours())}:00`);
    v25.push(p25(i));
    v10.push(i % 5 === 0 ? null : 80 + i);
  }
  return {
    current: { time: times[0], pm2_5: v25[0], pm10: null as number | null },
    hourly: { time: times, pm2_5: v25, pm10: v10 },
  };
}

function stubFetch(payload: unknown | Error) {
  const fn = vi.fn(async (_url: string | URL, _init?: RequestInit) => {
    if (payload instanceof Error) throw payload;
    return new Response(JSON.stringify(payload), { status: 200 });
  });
  vi.stubGlobal("fetch", fn);
  return fn;
}

describe("getAirData (live Open-Meteo feed)", () => {
  it("computes current AQI/band/GRAP and the 24h horizon from the feed", async () => {
    const fetchMock = stubFetch(buildSeries((i) => 100 - i));
    const data = await getAirData("delhi");

    expect(fetchMock.mock.calls.length).toBeGreaterThanOrEqual(1);
    expect(String(fetchMock.mock.calls[0][0])).toContain("air-quality-api.open-meteo.com");
    expect(data.source).toBe("open-meteo-live");
    expect(data.provenance).toContain("Open-Meteo");
    expect(data.fetchedAt).toMatch(/^\d{2}:\d{2} IST$/);
    expect(data.city.id).toBe("delhi");

    expect(data.current.pm25).toBe(100);
    expect(data.current.aqi).toBe(aqiFromPm25(100));
    expect(data.current.band.key).toBe("poor"); // AQI 234
    expect(data.grap.stage).toBe(1); // GRAP I at 201-300

    expect(data.hourly).toHaveLength(24);
    expect(data.hourly[0].pm25).toBe(100);
    expect(data.hourly[23].pm25).toBe(77);
    expect(data.hourly[0].pm10).toBeNull(); // feed omitted -> null, never fabricated
    expect(data.hourly[1].pm10).toBe(81);
    expect(data.cleanest.pm25).toBe(77);
    expect(data.dirtiest.pm25).toBe(100);
    expect(data.dirtiest.hour).toBe(istNow().getUTCHours());
  });

  it("handles single-digit month/day keys (padded ISO alignment)", async () => {
    // Freeze "now" at a date whose IST day is the 6th of a single-digit month.
    // The feed keys are padded ("2026-12-06"); the engine must match them.
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-05T21:30:00Z")); // IST: 2026-12-06 03:00
    stubFetch(buildSeries(() => 120));
    const data = await getAirData("gurugram");
    expect(data.hourly).toHaveLength(24);
    expect(data.hourly[0].hour).toBe(3); // 03:00 IST
    expect(data.city.id).toBe("gurugram");
  });

  it("wraps a dead feed in AirFeedError after retrying", async () => {
    const fetchMock = stubFetch(new Error("ECONNRESET"));
    const err = await getAirData("noida").catch((e) => e);
    expect(err).toBeInstanceOf(AirFeedError);
    expect(err.message).toMatch(/Noida/);
    expect(fetchMock.mock.calls.length).toBe(3); // 0s + 400ms + 1200ms retries
  }, 10000);

  it("falls back to Delhi when the city id is unknown", async () => {
    stubFetch(buildSeries(() => 50));
    const data = await getAirData("atlantis");
    expect(data.city.id).toBe("delhi");
  });
});

// ---------------------------------------------------------------------------
// Day planner
// ---------------------------------------------------------------------------

function syntheticDay(): HourPoint[] {
  const pts: HourPoint[] = [];
  for (let h = 0; h < 24; h++) {
    const pm25 = h === 7 ? 300 : h === 14 ? 60 : 100;
    pts.push({ hour: h, hourLabel: `${pad(h)}:00`, pm25, pm10: null, aqi: aqiFromPm25(pm25), band: null! });
  }
  return pts;
}

describe("planDay", () => {
  const pts = syntheticDay();

  it("shifts flexible activities to the cleanest feasible hour", () => {
    const plan = planDay(pts, ["school", "commute", "jog", "market", "airing"]);
    expect(plan.shifts).toHaveLength(5);
    const byId = Object.fromEntries(plan.shifts.map((s) => [s.id, s]));

    // Jog: 07:00 peak (300) -> 14:00 dip (60)
    expect(byId.jog.plannedPm25).toBe(300);
    expect(byId.jog.betterHour).toBe(14);
    expect(byId.jog.betterPm25).toBe(60);
    expect(byId.jog.deltaPm25).toBe(240);
    expect(byId.jog.deltaPct).toBe(80);
    expect(byId.jog.feasible).toBe(true);

    // Market: 18:00 (100) -> 14:00 (60)
    expect(byId.market.betterHour).toBe(14);
    expect(byId.market.deltaPm25).toBe(40);

    // Commute: window 8-11 is uniformly 100 -> no better hour, not feasible
    expect(byId.commute.betterHour).toBe(9);
    expect(byId.commute.feasible).toBe(false);

    // School is fixed by definition
    expect(byId.school.plannedHour).toBe(8);
    expect(byId.school.feasible).toBe(false);
    expect(byId.airing.betterHour).toBe(14);

    expect(plan.cleanestHourLabel).toBe("14:00");
    expect(plan.cleanestPm25).toBe(60);
    expect(plan.dirtiestHourLabel).toBe("07:00");
    expect(plan.dirtiestPm25).toBe(300);
    // 240 * 45/60 (jog) + 40 * 1 (market) + 240 * 20/60 (airing)
    expect(plan.totalExposureMoved).toBe(300);
  });

  it("only plans selected activities and ignores unknown ids", () => {
    const plan = planDay(pts, ["jog", "not-an-activity"]);
    expect(plan.shifts).toHaveLength(1);
    expect(plan.shifts[0].id).toBe("jog");
  });

  it("returns empty shifts for an empty selection without crashing", () => {
    const plan = planDay(pts, []);
    expect(plan.shifts).toHaveLength(0);
    expect(plan.totalExposureMoved).toBe(0);
  });

  it("catalog integrity: 5 activities, 3 swap categories with valid baselines", () => {
    expect(new Set(ACTIVITY_DEFS.map((d) => d.id)).size).toBe(5);
    for (const cat of SWAP_CATEGORIES) {
      expect(cat.options.some((o) => o.id === cat.baselineId)).toBe(true);
    }
  });
});

// ---------------------------------------------------------------------------
// Indoor ranking
// ---------------------------------------------------------------------------

describe("rankIndoorHacks", () => {
  it("ranks the non-myth hacks and appends the myth last at rank 0", () => {
    const { hacks } = rankIndoorHacks("apartment", 120, 3000);
    expect(hacks).toHaveLength(10); // 9 real + 1 myth
    const real = hacks.filter((h) => !h.myth);
    const myth = hacks.filter((h) => h.myth);
    expect(real).toHaveLength(9);
    expect(myth).toHaveLength(1);
    expect(real.map((h) => h.rank)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(myth[0].rank).toBe(0);
    // Sorted by score, descending
    for (let i = 1; i < real.length; i++) {
      expect(real[i - 1].score).toBeGreaterThanOrEqual(real[i].score);
    }
  });

  it("applies the reduction with the per-home-type factor at reference size", () => {
    const { hacks, roomFactor } = rankIndoorHacks("apartment", 120, 3000);
    expect(roomFactor).toBe(1);
    const boxfan = hacks.find((h) => h.id === "boxfan")!;
    expect(boxfan.effectiveReduction).toBe(82); // 75 / 0.92 apartment factor
    expect(boxfan.affordable).toBe(true);
    const purifier = hacks.find((h) => h.id === "purifier")!;
    expect(purifier.affordable).toBe(false); // Rs 12,000 > Rs 3,000 budget
  });

  it("scales by room size with the documented clamp 0.5..2.2", () => {
    const big = rankIndoorHacks("apartment", 400, 5000);
    expect(big.roomFactor).toBeCloseTo(2.2);
    expect(big.hacks.find((h) => h.id === "boxfan")!.effectiveReduction).toBe(37); // 75 / (2.2 * 0.92)

    const small = rankIndoorHacks("apartment", 40, 5000);
    expect(small.roomFactor).toBe(0.5);
    expect(small.hacks.find((h) => h.id === "boxfan")!.effectiveReduction).toBe(92); // capped
  });

  it("boosts independent homes and dampens floors", () => {
    const ind = rankIndoorHacks("independent", 120, 3000);
    expect(ind.hacks.find((h) => h.id === "boxfan")!.effectiveReduction).toBe(67); // 75 / 1.12
    const floor = rankIndoorHacks("floor", 120, 3000);
    expect(floor.hacks.find((h) => h.id === "boxfan")!.effectiveReduction).toBe(75);
  });
});

// ---------------------------------------------------------------------------
// Sustainable swaps
// ---------------------------------------------------------------------------

describe("computeSwaps", () => {
  it("reports zero impact when every category stays at the baseline", () => {
    const { results, totals } = computeSwaps({});
    expect(results).toHaveLength(3);
    for (const r of results) {
      expect(r.selected.id).toBe(r.baseline.id);
      expect(r.co2KgAvoided).toBe(0);
      expect(r.pmGramsAvoided).toBe(0);
    }
    expect(totals).toEqual({ co2Kg: 0, pmGrams: 0, rupees: 0, scooterKm: 0, cigarettes: 0 });
  });

  it("computes weekly savings with the documented translations", () => {
    const { results, totals } = computeSwaps({ commute: "cycle", heating: "layers", waste: "municipal" });
    const byId = Object.fromEntries(results.map((r) => [r.category, r]));

    expect(byId.commute.co2KgAvoided).toBe(9);
    expect(byId.commute.pmGramsAvoided).toBe(0.9);
    expect(byId.commute.rupeesSaved).toBe(240);

    expect(byId.heating.co2KgAvoided).toBe(9.2);
    expect(byId.heating.pmGramsAvoided).toBe(35);

    expect(byId.waste.co2KgAvoided).toBe(2);
    expect(byId.waste.pmGramsAvoided).toBe(13.98);

    expect(totals.co2Kg).toBe(20.2);
    expect(totals.pmGrams).toBe(49.88);
    expect(totals.rupees).toBe(240);
    expect(totals.scooterKm).toBe(224); // 100 + 102 + 22
    expect(totals.cigarettes).toBe(3563); // 64 + 2500 + 999
  });

  it("never reports negative savings for worse-than-baseline choices", () => {
    const { results } = computeSwaps({ commute: "car" }); // petrol car is worse than scooter
    const commute = results.find((r) => r.category === "commute")!;
    expect(commute.co2KgAvoided).toBe(0);
    expect(commute.pmGramsAvoided).toBe(0);
    expect(commute.rupeesSaved).toBe(0);
    expect(commute.translation.length).toBeGreaterThan(10);
  });

  it("falls back to the baseline option for unknown selections", () => {
    const { results } = computeSwaps({ heating: "jetpack" });
    const heating = results.find((r) => r.category === "heating")!;
    expect(heating.selected.id).toBe("koora");
  });
});
