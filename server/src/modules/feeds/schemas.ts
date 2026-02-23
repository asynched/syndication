import { t, type UnwrapSchema } from "elysia";

export const createFeedSchema = t.Object({
  url: t.String({ format: "uri" }),
});

export type CreateFeed = UnwrapSchema<typeof createFeedSchema>;

export const createFeedResponse = t.Object({
  feedId: t.String({ format: "uuid" }),
});

export const feedSchema = t.Object({
  feedId: t.String({ format: "uuid" }),
  title: t.String({ maxLength: 255 }),
  description: t.String({ maxLength: 255 }),
  link: t.String({ format: "uri" }),
  categories: t.Array(t.String()),
  createdAt: t.Date(),
});
