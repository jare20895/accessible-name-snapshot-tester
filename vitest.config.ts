import { defineConfig } from "vitest/config";

export default defineConfig({
  // The React test (tests/react.test.tsx) uses the automatic JSX runtime.
  esbuild: { jsx: "automatic" },
  test: {
    environment: "jsdom",
    include: ["tests/**/*.test.ts", "tests/**/*.test.tsx"],
  },
});
