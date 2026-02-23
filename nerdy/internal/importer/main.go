package importer

import (
	"context"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"time"

	"github.com/mmcdole/gofeed"
)

const UserAgent string = "syndication-nerdy/1.0 (+https://syndication.asynched.tech)"

var (
	ErrNotModified error = errors.New("content wasn't modified")
)

type Importer struct {
	logger *slog.Logger
	client *http.Client
}

type FetchOptions struct {
	ETag         string
	LastModified string
}

type FetchResponse struct {
	ETag         string
	LastModified string
	Reader       io.ReadCloser
}

func New() *Importer {
	return &Importer{
		logger: slog.Default().With("name", "importer"),
		client: &http.Client{},
	}
}

func (i *Importer) Import(ctx context.Context, message ImportMessage) (Feed, map[string]string, error) {
	i.logger.Info("Running import", "url", message.URL)
	start := time.Now()

	response, err := i.fetch(ctx, message.URL, message.IntoOptions())

	if err != nil {
		return Feed{}, nil, err
	}

	defer response.Reader.Close()

	feed, err := i.parser().Parse(response.Reader)

	if err != nil {
		i.logger.Error("Failed to run import", "url", message.URL, "error", err)
		return Feed{}, nil, fmt.Errorf("failed to parse feed: %w", err)
	}

	ext := Extractor{feed}

	headers := map[string]string{
		"x-revalidate-etag":          response.ETag,
		"x-revalidate-last-modified": response.LastModified,
	}

	i.logger.Info("Feed extracted successfully", "execution_time", time.Since(start))
	return ext.ExtractFeed(), headers, nil
}

func (i *Importer) fetch(ctx context.Context, url string, options *FetchOptions) (FetchResponse, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, url, nil)

	if err != nil {
		return FetchResponse{}, fmt.Errorf("failed to create request: %w", err)
	}

	if options != nil {
		if options.ETag != "" {
			req.Header.Set("etag", options.ETag)
		}

		if options.LastModified != "" {
			req.Header.Set("if-modified-since", options.LastModified)
		}
	}

	res, err := i.client.Do(req)

	if err != nil {
		return FetchResponse{}, fmt.Errorf("failed to execute request: %w", err)
	}

	if res.StatusCode == http.StatusNotModified {
		_ = res.Body.Close()

		return FetchResponse{}, ErrNotModified
	}

	eTag := res.Header.Get("etag")
	modified := res.Header.Get("last-modified")

	return FetchResponse{
		Reader:       res.Body,
		ETag:         eTag,
		LastModified: modified,
	}, nil
}

func (i *Importer) parser() *gofeed.Parser {
	parser := gofeed.NewParser()

	parser.UserAgent = UserAgent
	parser.Client = i.client

	return parser
}
