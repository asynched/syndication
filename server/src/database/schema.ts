import {
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export const usersTable = pgTable("users", {
  userId: uuid().primaryKey().defaultRandom(),
  email: varchar({ length: 63 }).notNull().unique(),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

export const feedsTable = pgTable("feeds", {
  feedId: uuid().primaryKey().defaultRandom(),
  title: varchar({ length: 64 }).notNull(),
  description: varchar({ length: 255 }).notNull(),
  link: varchar({ length: 255 }).notNull(),
  url: varchar({ length: 255 }).notNull().unique(),
  etag: varchar({ length: 255 }),
  categories: jsonb().notNull().$type<string[]>().default([]),
  language: varchar({ length: 5 }).notNull(),
  publishedAt: timestamp({ withTimezone: true }),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

export const feedsCacheTable = pgTable("feeds_cache", {
  feedId: uuid()
    .primaryKey()
    .references(() => feedsTable.feedId),
  etag: varchar({ length: 63 }),
  lastModified: varchar({ length: 63 }),
  expiresAt: varchar({ length: 63 }),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

export const articlesTable = pgTable(
  "articles",
  {
    articleId: uuid().primaryKey().defaultRandom(),
    feedId: uuid()
      .notNull()
      .references(() => feedsTable.feedId, {
        onDelete: "cascade",
      }),
    guid: varchar({ length: 255 }).notNull().unique(),
    title: varchar({ length: 255 }).notNull(),
    description: text().notNull(),
    content: text().notNull(),
    imageUrl: varchar({ length: 255 }),
    link: varchar({ length: 255 }).notNull(),
    author: varchar({ length: 255 }).notNull(),
    categories: jsonb().notNull().$type<string[]>().default([]),
    publishedAt: timestamp({ withTimezone: true }).notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("idx_articles_feed_id").on(t.feedId)],
);
