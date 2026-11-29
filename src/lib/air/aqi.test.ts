import { describe, it, expect } from "vitest";
import { aqiFromPm25, bandFromAqi, bandFromPm25, grapForAqi, grapForBand, BANDS, GRAP_STAGES } from "./aqi";

describe("aqiFromPm25 (CPCB PM2.5 sub-index)", () => {
  it("maps segment boundaries exactly", () => {
    // [0,30] -> 0..50
    expect(aqiFromPm25(0)).toBe(0);
    expect(aqiFromPm25(15)).toBe(25);
    expect(aqiFromPm25(30)).toBe(50);
    // [30.1,60] -> 51..100
    expect(aqiFromPm25(45)).toBe(75);
    expect(aqiFromPm25(60)).toBe(100);
    // [60.1,90] -> 101..200
    expect(aqiFromPm25(75)).toBe(150);
    expect(aqiFromPm25(90)).toBe(200);
    // [90.1,120] -> 201..300
    expect(aqiFromPm25(105)).toBe(250);
    expect(aqiFromPm25(120)).toBe(300);
    // [120.1,250] -> 301..400
    expect(aqiFromPm25(185)).toBe(350);
    expect(aqiFromPm25(250)).toBe(400);
    // [250.1,500] -> 401..500
    expect(aqiFromPm25(375)).toBe(450);
    expect(aqiFromPm25(500)).toBe(500);
  });

  it("clamps negatives to 0 and extreme highs to 500", () => {
    expect(aqiFromPm25(-5)).toBe(0);
    expect(aqiFromPm25(600)).toBe(500);
    expect(aqiFromPm25(99999)).toBe(500);
  });

  it("is monotonically non-decreasing across the full domain", () => {
    let prev = 0;
    for (let v = 0; v <= 500; v += 0.5) {
      const aqi = aqiFromPm25(v);
      expect(aqi).toBeGreaterThanOrEqual(prev);
      prev = aqi;
    }
  });
});

describe("bandFromAqi (CPCB bands)", () => {
  it("splits at published boundaries", () => {
    expect(bandFromAqi(50).key).toBe("good");
    expect(bandFromAqi(51).key).toBe("satisfactory");
    expect(bandFromAqi(100).key).toBe("satisfactory");
    expect(bandFromAqi(101).key).toBe("moderate");
    expect(bandFromAqi(200).key).toBe("moderate");
    expect(bandFromAqi(201).key).toBe("poor");
    expect(bandFromAqi(300).key).toBe("poor");
    expect(bandFromAqi(301).key).toBe("very-poor");
    expect(bandFromAqi(400).key).toBe("very-poor");
    expect(bandFromAqi(401).key).toBe("severe");
    expect(bandFromAqi(500).key).toBe("severe");
  });

  it("exposes a chip class and advice for every band", () => {
    for (const band of Object.values(BANDS)) {
      expect(band.chip).toMatch(/bg-.*text-/);
      expect(band.advice.length).toBeGreaterThan(10);
    }
  });

  it("bandFromPm25 composes bandFromAqi(aqiFromPm25)", () => {
    expect(bandFromPm25(185).key).toBe("very-poor"); // AQI 350
    expect(bandFromPm25(105).key).toBe("poor"); // AQI 250
    expect(bandFromPm25(500).key).toBe("severe"); // AQI 500
    expect(bandFromPm25(10).key).toBe("good"); // AQI 17
  });
});

describe("GRAP stages", () => {
  it("matches stage thresholds used across NCR", () => {
    expect(grapForAqi(200).stage).toBe(0);
    expect(grapForAqi(201).stage).toBe(1);
    expect(grapForAqi(300).stage).toBe(1);
    expect(grapForAqi(301).stage).toBe(2);
    expect(grapForAqi(400).stage).toBe(2);
    expect(grapForAqi(401).stage).toBe(3);
    expect(grapForAqi(450).stage).toBe(3);
    expect(grapForAqi(451).stage).toBe(4);
  });

  it("maps bands to stages with the documented offsets", () => {
    expect(grapForBand("good").stage).toBe(0);
    expect(grapForBand("poor").stage).toBe(1);
    expect(grapForBand("very-poor").stage).toBe(2);
    expect(grapForBand("severe").stage).toBe(3);
  });

  it("defines five ordered stages with unique codes", () => {
    expect(GRAP_STAGES).toHaveLength(5);
    const codes = GRAP_STAGES.map((s) => s.code);
    expect(new Set(codes).size).toBe(5);
    for (const s of GRAP_STAGES) expect(s.measures.length).toBeGreaterThan(0);
  });
});
