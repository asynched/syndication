import Elysia from "elysia";
import openapi from "@elysiajs/openapi";
import cron, { Patterns } from "@elysiajs/cron";
import { feeds } from "src/modules/feeds";
import { logger } from "src/shared/logger";
import { feedService } from "src/modules/feeds/services";
import { articles, articlesByFeed } from "src/modules/articles";

const importFeeds = cron({
  name: "import_feeds",
  pattern: Patterns.EVERY_5_MINUTES,
  run: () => feedService.revalidate(),
});

const app = new Elysia()
  .use(openapi())
  .use(importFeeds)
  .use(feeds)
  .use(articles)
  .use(articlesByFeed);

app.listen(8080, (server) => {
  const addr = `http://${server.hostname}:${server.port}`;
  logger.info({ addr }, "Server is running");
});
