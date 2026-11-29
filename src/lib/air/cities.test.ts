import { describe, it, expect } from "vitest";
import { CITIES, getCity } from "./cities";

describe("CITIES catalog", () => {
  it("holds 16 cities with unique ids", () => {
    expect(CITIES).toHaveLength(16);
    const ids = CITIES.map((c) => c.id);
    expect(new Set(ids).size).toBe(16);
  });

  it("carries valid coordinates inside the India bounding box", () => {
    for (const c of CITIES) {
      expect(c.lat).toBeGreaterThan(6);
      expect(c.lat).toBeLessThan(38);
      expect(c.lon).toBeGreaterThan(68);
      expect(c.lon).toBeLessThan(98);
    }
  });

  it("lists the five NCR cities first for onboarding defaults", () => {
    expect(CITIES.slice(0, 5).map((c) => c.region)).toEqual([
      "NCR", "NCR", "NCR", "NCR", "NCR",
    ]);
  });
});

describe("getCity", () => {
  it("defaults to Delhi for null/undefined/empty", () => {
    expect(getCity(null).id).toBe("delhi");
    expect(getCity(undefined).id).toBe("delhi");
    expect(getCity("").id).toBe("delhi");
  });

  it("matches ids case-insensitively", () => {
    expect(getCity("MUMBAI").id).toBe("mumbai");
    expect(getCity("Bengaluru").id).toBe("bengaluru");
  });

  it("falls back to Delhi for unknown ids (never throws)", () => {
    expect(getCity("atlantis").id).toBe("delhi");
    expect(getCity("; DROP TABLE").id).toBe("delhi");
  });
});
