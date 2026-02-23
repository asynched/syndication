import { t } from "elysia";

const UUID = () => t.String({ format: "uuid" });
const URL = () => t.String({ format: "uri" });

export const articleSchema = t.Object({
  articleId: UUID(),
  feedId: UUID(),
  guid: t.String(),
  title: t.String(),
  description: t.String(),
  content: t.String(),
  imageUrl: t.Nullable(URL()),
  link: URL(),
  author: t.String(),
  categories: t.Array(t.String()),
  publishedAt: t.Date(),
  createdAt: t.Date(),
});

export const paginationSchema = t.Object({
  limit: t.Optional(t.Integer({ minimum: 1, maximum: 20 })),
  offset: t.Optional(t.Integer({ minimum: 0 })),
});
