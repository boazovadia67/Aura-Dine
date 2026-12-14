import "dotenv/config";
import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    globalSetup: ["./tests/global-setup.ts"],
    fileParallelism: false,
    // every query is a network round trip to the test branch
    testTimeout: 120_000,
    hookTimeout: 120_000,
    env: { DATABASE_URL: process.env.TEST_DATABASE_URL ?? "", SESSION_SECRET: "test-secret-test-secret-test-secret" },
  },
});
