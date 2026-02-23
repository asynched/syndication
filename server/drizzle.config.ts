import { defineConfig } from "drizzle-kit";
import { Environment } from "src/shared/env";

const DATABASE_URL = Environment.getOrThrow("DATABASE_URL");

export default defineConfig({
  dialect: "postgresql",
  schema: "src/database/schema.ts",
  out: "migrations",
  verbose: true,
  strict: true,
  casing: "snake_case",
  dbCredentials: {
    url: DATABASE_URL,
  },
});
