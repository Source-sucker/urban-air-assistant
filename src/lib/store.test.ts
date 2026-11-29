import { describe, it, expect, beforeEach } from "vitest";
import { useAirMitra } from "./store";

const initial = () => useAirMitra.setState(useAirMitra.getInitialState());

describe("AirMitra profile store", () => {
  beforeEach(initial);

  it("starts fresh: not onboarded, Delhi, default activities", () => {
    const s = useAirMitra.getState();
    expect(s.onboarded).toBe(false);
    expect(s.city).toBe("delhi");
    expect(s.activities).toEqual(["school", "commute", "jog", "market", "airing"]);
    expect(s.ledger).toEqual([]);
  });

  it("completes and resets onboarding", () => {
    useAirMitra.getState().completeOnboarding();
    expect(useAirMitra.getState().onboarded).toBe(true);
    useAirMitra.getState().resetOnboarding();
    expect(useAirMitra.getState().onboarded).toBe(false);
  });

  it("toggles planner activities without duplicating", () => {
    const s0 = useAirMitra.getState();
    expect(s0.activities).toContain("jog");
    s0.toggleActivity("jog");
    expect(useAirMitra.getState().activities).not.toContain("jog");
    useAirMitra.getState().toggleActivity("jog");
    expect(useAirMitra.getState().activities.filter((a) => a === "jog")).toHaveLength(1);
    useAirMitra.getState().toggleActivity("new-thing");
    expect(useAirMitra.getState().activities).toContain("new-thing");
  });

  it("updates profile fields used by the indoor planner", () => {
    const s = useAirMitra.getState();
    s.setCity("mumbai");
    s.setHomeType("independent");
    s.setRoomSqft(250);
    s.setBudgetInr(15000);
    s.setFamilyName("Sharma family");
    const after = useAirMitra.getState();
    expect(after.city).toBe("mumbai");
    expect(after.homeType).toBe("independent");
    expect(after.roomSqft).toBe(250);
    expect(after.budgetInr).toBe(15000);
    expect(after.familyName).toBe("Sharma family");
  });

  it("merges swap selections per category", () => {
    useAirMitra.getState().setSwap("commute", "metro");
    const s = useAirMitra.getState();
    expect(s.swaps.commute).toBe("metro");
    expect(s.swaps.heating).toBe("koora"); // untouched
    expect(s.swaps.waste).toBe("burn"); // untouched
  });

  it("dedupes ledger entries by key, newest first, capped at 40", () => {
    const s = useAirMitra.getState();
    s.addToLedger({ key: "indoor:boxfan", module: "indoor", title: "DIY box-fan filter", impact: "-75% PM2.5" });
    const firstTs = useAirMitra.getState().ledger[0].ts;
    s.addToLedger({ key: "indoor:boxfan", module: "indoor", title: "DIY box-fan filter", impact: "-75% PM2.5" });
    expect(useAirMitra.getState().ledger).toHaveLength(1); // dedupe by key
    expect(useAirMitra.getState().ledger[0].ts).toBe(firstTs); // original entry kept

    for (let i = 0; i < 45; i++) {
      useAirMitra.getState().addToLedger({ key: `planner:h${i}`, module: "planner", title: `shift ${i}`, impact: "-10" });
    }
    const ledger = useAirMitra.getState().ledger;
    expect(ledger).toHaveLength(40);
    expect(ledger[0].key).toBe("planner:h44"); // newest first
    expect(ledger.every((e, i) => i === 0 || e.ts <= ledger[i - 1].ts)).toBe(true);
    // the oldest entry was evicted by the 40-item cap
    expect(ledger.filter((e) => e.key === "indoor:boxfan")).toHaveLength(0);
  });

  it("removes and clears ledger entries", () => {
    const s = useAirMitra.getState();
    s.addToLedger({ key: "swaps:metro", module: "swaps", title: "Metro commute", impact: "-8.2 kg CO2/wk" });
    s.removeFromLedger("swaps:metro");
    expect(useAirMitra.getState().ledger).toHaveLength(0);
    useAirMitra.getState().addToLedger({ key: "swaps:metro", module: "swaps", title: "Metro commute", impact: "-8.2 kg CO2/wk" });
    useAirMitra.getState().clearLedger();
    expect(useAirMitra.getState().ledger).toHaveLength(0);
  });
});
