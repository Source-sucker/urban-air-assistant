import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

// Anchor every path to THIS config file's directory so the suite runs
// identically from any checkout, independent of the process cwd.
const root = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  test: {
    root,
    environment: "jsdom",
    globals: false,
    setupFiles: [fileURLToPath(new URL("./tests/setup.ts", import.meta.url))],
    include: ["src/**/*.test.{ts,tsx}", "tests/**/*.test.{ts,tsx}"],
    coverage: {
      provider: "v8",
      reporter: ["text", "lcov"],
      include: ["src/lib/**", "src/app/api/**"],
      exclude: ["src/**/*.test.*", "src/**/*.d.ts"],
    },
  },
  resolve: {
    alias: [{ find: /^@\/(.*)/, replacement: `${root}src/$1` }],
  },
});
