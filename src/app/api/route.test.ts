import { describe, it, expect } from "vitest";
import { GET } from "./route";

describe("GET /api (service heartbeat)", () => {
  it("identifies the service and the challenge", async () => {
    const res = await GET();
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.ok).toBe(true);
    expect(json.service).toBe("airmitra");
    expect(json.challenge).toContain("Urban Air Quality Assistant");
    expect(typeof json.time).toBe("string");
  });
});
