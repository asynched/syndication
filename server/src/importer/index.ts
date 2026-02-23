import { Environment } from "src/shared/env";

type Null<T> = T | null;

type FailureReason = {
  message: string;
  error: string;
};

export type Cache = {
  etag?: Null<string>;
  lastModified?: Null<string>;
};

export type Feed = {
  title: string;
  description: string;
  link: string;
  url: string;
  categories: string[];
  language: string;
  publishedAt: Date;
  articles: Article[];
};

export type Article = {
  guid: string;
  title: string;
  description: string;
  content: string;
  imageUrl?: string;
  link: string;
  author: string;
  categories: string[];
  publishedAt: Date;
};

export type ImporterResponse = {
  cache: Cache;
  data: Feed;
};

export class Importer {
  constructor(private readonly baseUrl: string) {}

  async onDemand(url: string, cache: Cache = {}): Promise<ImporterResponse> {
    const headers = new Headers({
      "content-type": "application/json",
    });

    if (cache.etag) {
      headers.set("x-revalidate-etag", cache.etag);
    }

    if (cache.lastModified) {
      headers.set("x-revalidate-last-modified", cache.lastModified);
    }

    const response = await fetch(`${this.baseUrl}/v1/import/on-demand`, {
      method: "POST",
      headers: headers,
      body: JSON.stringify({
        url,
      }),
    });

    if (!response.ok) {
      if (response.status == 304)
        throw new NotModifiedException("Content was not modified in cache");

      const reason = (await response.json()) as FailureReason;

      throw new FailedImportException(
        "Failed to import data",
        response.status,
        reason,
      );
    }

    const etag = response.headers.get("x-revalidate-etag");
    const lastModified = response.headers.get("x-revalidate-last-modified");

    const data = (await response.json()) as Feed;

    data.publishedAt = new Date(data.publishedAt);

    data.articles = data.articles.map((article) => ({
      ...article,
      publishedAt: new Date(article.publishedAt),
    }));

    return {
      cache: {
        etag: etag,
        lastModified: lastModified,
      },
      data,
    };
  }
}

export class NotModifiedException extends Error {
  constructor(message: string) {
    super(message);
    this.name = NotModifiedException.name;
  }
}

export class FailedImportException extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly reason: FailureReason,
  ) {
    super(message);
    this.name = FailedImportException.name;
  }
}

export const importer = new Importer(Environment.getOrThrow("IMPORTER_URL"));
