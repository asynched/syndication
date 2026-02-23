package importer

import (
	"net/http"
	"time"

	"github.com/mmcdole/gofeed"
)

type ImportMessage struct {
	URL          string `json:"url"`
	ETag         string `json:"etag"`
	LastModified string `json:"lastModified"`
}

func (i *ImportMessage) WithHeaders(header http.Header) *ImportMessage {
	i.ETag = header.Get("x-revalidate-etag")
	i.LastModified = header.Get("x-revalidate-last-modified")

	return i
}

func (i *ImportMessage) IntoOptions() *FetchOptions {
	if i.ETag == "" && i.LastModified == "" {
		return nil
	}

	return &FetchOptions{
		ETag:         i.ETag,
		LastModified: i.LastModified,
	}
}

type Extractor struct {
	feed *gofeed.Feed
}

type Feed struct {
	Title       string    `json:"title"`
	Description string    `json:"description"`
	Link        string    `json:"link"`
	URL         string    `json:"url"`
	Categories  []string  `json:"categories"`
	Language    string    `json:"language"`
	PublishedAt time.Time `json:"publishedAt"`
	Articles    []Article `json:"articles"`
}

type Article struct {
	GUID        string    `json:"guid"`
	Title       string    `json:"title"`
	Description string    `json:"description"`
	Content     string    `json:"content"`
	ImageURL    *string   `json:"imageUrl"`
	Link        string    `json:"link"`
	Author      string    `json:"author"`
	Categories  []string  `json:"categories"`
	PublishedAt time.Time `json:"publishedAt"`
}

func (e *Extractor) ExtractFeed() Feed {
	categories := make([]string, 0)

	if e.feed.Categories != nil {
		categories = e.feed.Categories
	}

	var timestamp *time.Time

	if e.feed.PublishedParsed != nil {
		timestamp = e.feed.PublishedParsed
	} else if e.feed.UpdatedParsed != nil {
		timestamp = e.feed.UpdatedParsed
	} else {
		panic("neither 'published' nor 'updated' were found for feed")
	}

	return Feed{
		Title:       e.feed.Title,
		Description: e.feed.Description,
		Link:        e.feed.Link,
		URL:         e.feed.FeedLink,
		Categories:  categories,
		Language:    e.feed.Language,
		PublishedAt: *timestamp,
		Articles:    e.ExtractArticles(),
	}
}

func (e *Extractor) ExtractArticles() []Article {
	articles := make([]Article, e.feed.Len())

	for idx, item := range e.feed.Items {
		article := Article{
			GUID:        item.GUID,
			Title:       item.Title,
			Description: item.Description,
			Content:     item.Content,
			ImageURL:    nil, // TODO
			Author:      "",  // TODO
			Link:        item.Link,
			Categories:  item.Categories,
			PublishedAt: *item.PublishedParsed,
		}

		if item.Authors != nil && len(item.Authors) > 0 {
			article.Author = item.Authors[0].Name
		}

		if item.Image != nil {
			article.ImageURL = &item.Image.URL
		}

		if article.Categories == nil {
			article.Categories = make([]string, 0)
		}

		articles[idx] = article
	}

	return articles
}
