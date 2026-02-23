package handlers

import (
	"net/http"
	"time"

	"github.com/asynched/syndication/nerdy/internal/handlers/serde"
)

func Health() Handler {
	return func(w http.ResponseWriter, r *http.Request) error {
		return serde.Encode(w, http.StatusOK, serde.JSON{
			"message":   "server is running",
			"timestamp": time.Now(),
		})
	}
}
