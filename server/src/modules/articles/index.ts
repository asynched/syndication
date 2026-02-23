import Elysia, { t } from "elysia";
import { articleSchema, paginationSchema } from "./schemas";
import { articleService } from "./services";

export const articles = new Elysia({ prefix: "/v1/articles" }).get(
  "/",
  ({ query }) => articleService.findMany(query.limit, query.offset),
  {
    query: paginationSchema,
    detail: {
      tags: ["articles"],
    },
    response: {
      200: t.Array(articleSchema),
    },
  },
);

export const articlesByFeed = new Elysia({
  prefix: "/v1/feeds/:feedId/articles",
})
  .get(
    "/",
    ({ params, query }) =>
      articleService.findManyForFeed(params.feedId, query.limit, query.offset),
    {
      params: t.Object({ feedId: t.String({ format: "uuid" }) }),
      query: paginationSchema,
      detail: {
        tags: ["feeds", "articles"],
      },
      response: {
        200: t.Array(articleSchema),
      },
    },
  )
  .get(
    "/:articleId",
    ({ params }) => articleService.findById(params.articleId),
    {
      params: t.Object({
        feedId: t.String({ format: "uuid" }),
        articleId: t.String({ format: "uuid" }),
      }),
      query: paginationSchema,
      detail: {
        tags: ["feeds", "articles"],
      },
      response: {
        200: articleSchema,
      },
    },
  );
