import { drizzle } from "drizzle-orm/bun-sql";
import { SQL } from "bun";
import { articlesTable, feedsTable } from "./schema";
import { Environment } from "src/shared/env";

const client = new SQL(Environment.getOrThrow("DATABASE_URL"));

export const database = drizzle(client, {
  casing: "snake_case",
  schema: {
    feeds: feedsTable,
    articles: articlesTable,
  },
});

export type Database = typeof database;
