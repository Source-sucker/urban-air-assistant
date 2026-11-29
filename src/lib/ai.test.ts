import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { lockNumbers, explain, fallbackText } from "./ai";

// Deterministic Gemini double: "gemini-flash-latest" always fails (exercises
// the cascade), the next candidate answers with a canned narration that
// deliberately contains one number absent from any payload (999).
const state = vi.hoisted(() => ({ mode: "ok" as "ok" | "fail" }));

vi.mock("@google/generative-ai", () => ({
  GoogleGenerativeAI: class {
    getGenerativeModel({ model }: { model: string }) {
      if (state.mode === "fail") {
        return { generateContent: async () => { throw new Error("gemini unavailable"); } };
      }
      if (model === "gemini-flash-latest") {
        return { generateContent: async () => { throw new Error("quota exceeded"); } };
      }
      return {
        generateContent: async () => ({
          response: { text: () => "Current AQI is 250 and PM2.5 is 145. Mystery figure: 999." },
        }),
      };
    }
  },
}));

const PAYLOAD = { current: { aqi: 250, pm25: 145, bandLabel: "Poor" } };

describe("lockNumbers (mechanical honesty lock)", () => {
  it("keeps every number that exists in the payload", () => {
    const { text, locked } = lockNumbers("AQI 250 and PM2.5 145 right now.", PAYLOAD);
    expect(text).toBe("AQI 250 and PM2.5 145 right now.");
    expect(locked).toBe(0);
  });

  it("replaces numbers the payload never contained", () => {
    const { text, locked } = lockNumbers("AQI 250, secret 999 and 1234.", PAYLOAD);
    expect(text).toContain("250");
    expect(text).not.toContain("999");
    expect(text).not.toContain("1234");
    expect(text).toContain("…");
    expect(locked).toBe(2);
  });

  it("allows numbers embedded in payload strings (e.g. times 14:00)", () => {
    const payload = { cleanest: { hourLabel: "14:00" } };
    const { text, locked } = lockNumbers("Ventilate around 14:00 for best air.", payload);
    expect(locked).toBe(0);
    expect(text).toContain("14:00");
  });

  it("whitelists general constants the narrator legitimately uses", () => {
    const { locked } = lockNumbers("within 2.5 km, 10 cities, next 24 h, 45 min, 0.5 h", {});
    expect(locked).toBe(0);
  });

  it("never touches text without digits", () => {
    const { text, locked } = lockNumbers("Air is bad, stay indoors.", PAYLOAD);
    expect(text).toBe("Air is bad, stay indoors.");
    expect(locked).toBe(0);
  });
});

describe("explain", () => {
  beforeEach(() => {
    state.mode = "ok";
    vi.stubEnv("GEMINI_API_KEY", "test-key");
  });
  afterEach(() => vi.unstubAllEnvs());

  it("falls back to the deterministic narrator when no key is set", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    const res = await explain("air", PAYLOAD);
    expect(res.model).toBe("template-fallback");
    expect(res.locked).toBe(0);
    expect(res.text).toContain("145");
    expect(res.text).toContain("250");
  });

  it("walks the cascade and labels the model that answered", async () => {
    const res = await explain("air", PAYLOAD);
    expect(res.model).toBe("gemini-2.5-flash"); // flash-latest failed, this one answered
    expect(res.text).toContain("250");
    expect(res.text).toContain("145");
    expect(res.text).not.toContain("999"); // number-lock stripped it
    expect(res.locked).toBe(1);
  });

  it("returns the honest template fallback when every candidate fails", async () => {
    state.mode = "fail";
    const res = await explain("air", PAYLOAD);
    expect(res.model).toBe("template-fallback");
    expect(res.text).toContain("145");
  });

  it("has a deterministic fallback for every topic", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    for (const topic of ["air", "planner", "indoor", "swaps", "ledger", "unknown-topic"]) {
      const res = await explain(topic, {
        current: { pm25: 145, aqi: 250, bandLabel: "Poor" },
        plan: { totalExposureMoved: 300, cleanestHourLabel: "14:00", cleanestPm25: 60 },
        hacks: [{ title: "DIY box-fan filter", effectiveReduction: 75, costInr: 2200, evidence: "field studies" }],
        totals: { co2Kg: 20.2, pmGrams: 49.88, scooterKm: 224, cigarettes: 3563, rupees: 240 },
      });
      expect(res.text.length).toBeGreaterThan(20);
      expect(res.model).toBe("template-fallback");
    }
  });

  it("template fallbacks only ever contain payload numbers", () => {
    // Every digit in the generated text must be present in the payload —
    // the same guarantee the runtime applies to Gemini output.
    const payload = { current: { pm25: 145, aqi: 250, bandLabel: "Poor" }, cleanest: { hourLabel: "14:00", pm25: 60 }, grap: { summary: "GRAP I is active" } };
    const text = fallbackText("air", payload);
    const allowed = new Set(["2.5", "10", "24", "45", "0.5"]);
    const walk = (v: unknown) => {
      if (v == null) return;
      if (typeof v === "number") { allowed.add(String(v)); allowed.add(String(Math.round(v))); allowed.add(v.toFixed(1)); allowed.add(v.toFixed(2)); return; }
      if (typeof v === "string") { for (const m of v.matchAll(/\d+(?:\.\d+)?/g)) allowed.add(m[0]); return; }
      if (Array.isArray(v)) v.forEach(walk);
      else if (typeof v === "object") Object.values(v as Record<string, unknown>).forEach(walk);
    };
    walk(payload);
    for (const m of text.matchAll(/\d+(?:\.\d+)?/g)) {
      expect(allowed.has(m[0])).toBe(true);
    }
  });
});
