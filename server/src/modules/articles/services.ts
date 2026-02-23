import { desc, eq } from "drizzle-orm";
import { database, type Database } from "src/database";
import { articlesTable } from "src/database/schema";
import { HttpException } from "src/shared/errors";

export class ArticleService {
  constructor(private readonly database: Database) {}

  async findMany(limit: number = 20, offset: number = 0) {
    const articles = await this.database.query.articles.findMany({
      orderBy: desc(articlesTable.publishedAt),
      limit,
      offset,
    });

    return articles;
  }

  async findManyForFeed(
    feedId: string,
    limit: number = 20,
    offset: number = 0,
  ) {
    const articles = await this.database.query.articles.findMany({
      orderBy: desc(articlesTable.createdAt),
      where: eq(articlesTable.feedId, feedId),
      limit,
      offset,
    });

    return articles;
  }

  async findById(articleId: string) {
    const article = await this.database.query.articles.findFirst({
      where: eq(articlesTable.articleId, articleId),
    });

    if (!article) {
      throw new HttpException("Article not found", 404);
    }

    return article;
  }
}

export const articleService = new ArticleService(database);
