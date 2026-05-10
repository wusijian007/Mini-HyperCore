import { defineConfig } from "vitest/config";

export default defineConfig({
  root: ".",
  cacheDir: "./node_modules/.vitest",
  test: {
    include: ["packages/core/src/**/*.test.ts"],
    environment: "node"
  }
});
