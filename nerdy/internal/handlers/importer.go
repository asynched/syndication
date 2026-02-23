package handlers

import (
	"errors"
	"net/http"

	"github.com/asynched/syndication/nerdy/internal/handlers/serde"
	"github.com/asynched/syndication/nerdy/internal/importer"
)

func HandleImport(runner *importer.Importer) Handler {
	return func(w http.ResponseWriter, r *http.Request) error {
		var message importer.ImportMessage

		if err := serde.Decode(r, &message); err != nil {
			return serde.Encode(w, http.StatusNotAcceptable, serde.JSON{
				"message": "Failed to parse content",
				"error":   err.Error(),
			})
		}

		message.WithHeaders(r.Header)

		feed, headers, err := runner.Import(r.Context(), message)

		if err != nil {
			if errors.Is(err, importer.ErrNotModified) {
				return serde.Encode(w, http.StatusNotModified, serde.JSON{
					"message": "Content wasn't modified",
				})
			}

			return serde.Encode(w, http.StatusBadRequest, serde.JSON{
				"message": "Failed to import feed",
				"error":   err.Error(),
			})
		}

		for key, value := range headers {
			w.Header().Set(key, value)
		}

		return serde.Encode(w, http.StatusOK, feed)
	}
}
