package main

import (
	"log/slog"
	"net/http"

	"github.com/asynched/syndication/nerdy/internal/handlers"
	"github.com/asynched/syndication/nerdy/internal/importer"
)

func main() {
	slog.Info("Initializing server")

	// Handlers
	handler := http.NewServeMux()

	// Services
	runner := importer.New()

	// Endpoints
	handler.Handle("GET /health", handlers.Health())
	handler.Handle("POST /v1/import/on-demand", handlers.HandleImport(runner))

	slog.Info("Server running", "addr", ":9999")
	if err := http.ListenAndServe(":9999", handler); err != nil {
		slog.Error("Failed to run server", "error", err)
	}
}
