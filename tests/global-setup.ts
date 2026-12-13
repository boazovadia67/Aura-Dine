import "dotenv/config";
import { execSync } from "node:child_process";

const endpoint = (url: string) => new URL(url).hostname.replace("-pooler", "");

// Tests delete every row, so they only run against a separate Neon branch.
export default function setup() {
  const test = process.env.TEST_DATABASE_URL;
  if (!test) throw new Error("Set TEST_DATABASE_URL to the connection string of a Neon test branch (see .env.example).");
  // process.env.DATABASE_URL here is the app's: vitest applies its `env` override to the workers only.
  for (const app of [process.env.DATABASE_URL, process.env.DATABASE_URL_UNPOOLED]) {
    if (app && endpoint(app) === endpoint(test)) throw new Error("TEST_DATABASE_URL points at the app's database. Use a separate branch.");
  }
  execSync("npx prisma db push", { env: { ...process.env, DATABASE_URL: test, DATABASE_URL_UNPOOLED: test }, stdio: "inherit" });
}
