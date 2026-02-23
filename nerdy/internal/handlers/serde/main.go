package serde

import (
	"encoding/json"
	"fmt"
	"net/http"
)

type JSON = map[string]any

func Encode(w http.ResponseWriter, status int, data any) error {
	w.Header().Set("content-type", "application/json")
	w.WriteHeader(status)

	return json.NewEncoder(w).Encode(data)
}

func Decode(r *http.Request, data any) error {
	if ctype := r.Header.Get("content-type"); ctype != "application/json" {
		return fmt.Errorf("invalid content-type: %s", ctype)
	}

	return json.NewDecoder(r.Body).Decode(data)
}
