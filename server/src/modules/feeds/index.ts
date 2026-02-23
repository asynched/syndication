import Elysia, { t } from "elysia";
import { feedService } from "./services";
import { createFeedResponse, feedSchema } from "./schemas";

export const feeds = new Elysia({ prefix: "/v1/feeds" })
  .post(
    "/",
    async ({ body, status }) => {
      const feed = await feedService.createFeed(body);

      return status(201, { feedId: feed.feedId });
    },
    {
      body: t.Object({
        url: t.String({ format: "uri" }),
      }),
      detail: {
        tags: ["feeds"],
      },
      response: {
        201: createFeedResponse,
      },
    },
  )
  .post(
    "/revalidate/on-demand",
    () => {
      feedService.revalidate();

      return {
        status: "ENQUEUED" as const,
      };
    },
    {
      headers: t.Object({
        "x-admin-key": t.String(),
      }),
      response: {
        200: t.Object({
          status: t.Literal("ENQUEUED"),
        }),
      },
      detail: {
        tags: ["feeds"],
      },
    },
  )
  .get("/", () => feedService.listFeeds(), {
    detail: { tags: ["feeds"] },
    response: {
      200: t.Array(feedSchema),
    },
  });
