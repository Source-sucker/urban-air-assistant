// Shared Vitest setup: clean state between tests so no mock, env stub or
// persisted store state leaks across cases.
import { afterEach } from "vitest";
import { vi } from "vitest";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  if (typeof localStorage !== "undefined") localStorage.clear();
});
