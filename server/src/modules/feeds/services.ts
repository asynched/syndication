import { database, type Database } from "src/database";
import type { CreateFeed } from "./schemas";
import {
  articlesTable,
  feedsCacheTable,
  feedsTable,
} from "src/database/schema";
import { HttpException } from "src/shared/errors";
import { eq } from "drizzle-orm";
import {
  FailedImportException,
  Importer,
  importer,
  NotModifiedException,
} from "src/importer";
import { logger } from "src/shared/logger";

export class FeedService {
  constructor(
    private readonly database: Database,
    private readonly importer: Importer,
  ) {}

  async createFeed(data: CreateFeed) {
    const feedExists = await this.database.query.feeds.findFirst({
      where: eq(feedsTable.url, data.url),
    });

    if (feedExists) {
      throw new HttpException("Feed already exists", 409);
    }

    const { data: feed, cache } = await this.importer.onDemand(data.url);

    try {
      return await this.database.transaction(async (tx) => {
        const [newFeed] = await tx
          .insert(feedsTable)
          .values({
            title: feed.title,
            description: feed.description,
            link: feed.link,
            url: feed.url,
            categories: feed.categories,
            language: feed.language,
            publishedAt: feed.publishedAt,
          })
          .returning({
            feedId: feedsTable.feedId,
          });

        if (!newFeed) {
          throw new HttpException("Failed to create imported feed", 500);
        }

        await tx.insert(feedsCacheTable).values({
          feedId: newFeed.feedId,
          etag: cache.etag,
          lastModified: cache.lastModified,
        });

        await tx.insert(articlesTable).values(
          feed.articles.map((article) => ({
            feedId: newFeed.feedId,
            guid: article.guid,
            title: article.title,
            description: article.description,
            content: article.content,
            imageUrl: article.imageUrl,
            link: article.link,
            author: article.author,
            categories: article.categories,
            publishedAt: article.publishedAt,
          })),
        );

        return newFeed;
      });
    } catch (ex) {
      console.error(ex);
      throw ex;
    }
  }

  async listFeeds() {
    const feeds = await this.database.query.feeds.findMany();

    return feeds.map((feed) => ({
      feedId: feed.feedId,
      title: feed.title,
      description: feed.description,
      link: feed.link,
      categories: feed.categories,
      language: feed.language,
      createdAt: feed.createdAt,
    }));
  }

  async revalidate() {
    const feeds = await this.database
      .select({
        feedId: feedsTable.feedId,
        url: feedsTable.url,
        cache: {
          etag: feedsCacheTable.etag,
          lastModified: feedsCacheTable.lastModified,
          expiresAt: feedsCacheTable.expiresAt,
        },
      })
      .from(feedsTable)
      .innerJoin(
        feedsCacheTable,
        eq(feedsTable.feedId, feedsCacheTable.feedId),
      );

    for (const feed of feeds) {
      try {
        const response = await this.importer.onDemand(feed.url, {
          etag: feed.cache.etag,
          lastModified: feed.cache.lastModified,
        });

        await this.database.transaction(async (tx) => {
          await tx
            .update(feedsTable)
            .set({
              publishedAt: response.data.publishedAt,
              updatedAt: new Date(),
            })
            .where(eq(feedsTable.feedId, feed.feedId))
            .execute();

          await tx
            .update(feedsCacheTable)
            .set({
              etag: response.cache.etag,
              lastModified: response.cache.lastModified,
            })
            .where(eq(feedsCacheTable.feedId, feed.feedId));

          await tx
            .insert(articlesTable)
            .values(
              response.data.articles.map((article) => ({
                feedId: feed.feedId,
                guid: article.guid,
                title: article.title,
                description: article.description,
                content: article.content,
                imageUrl: article.imageUrl,
                link: article.link,
                author: article.author,
                categories: article.categories,
                publishedAt: article.publishedAt,
              })),
            )
            .onConflictDoNothing()
            .execute();
        });

        logger.info({ feedId: feed.feedId }, "Successfully imported feed");
      } catch (ex) {
        if (ex instanceof NotModifiedException) {
          logger.warn(
            { feedId: feed.feedId },
            "Failed to import because content wasn't changed (cache hit)",
          );
        } else if (ex instanceof FailedImportException) {
          logger.error(
            {
              status: ex.status,
              reason: ex.reason,
              feedId: feed.feedId,
            },
            "Failed to import content because of a server error",
          );
        } else {
          logger.error(
            { message: (ex as Error).message, feedId: feed.feedId },
            "Failed to import due to an internal error",
          );
        }
      }
    }
  }
}

export const feedService = new FeedService(database, importer);
