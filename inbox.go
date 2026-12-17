// Package onetapinbox renders inbox buttons without JavaScript or network lookups.
// Render the link after sending mail. The embedded assets are served by your
// application. A click goes directly to webmail without a tracking redirect.
package onetapinbox

import (
	"embed"
	"encoding/json"
	"html/template"
	"io/fs"
	"net/http"
	"strings"
	"unicode"
)

//go:embed src/widget.css src/icons/*
var assets embed.FS

//go:embed src/catalog.json
var data []byte

var catalog struct {
	CSS     string
	Unknown [2]string
	Domains map[string]int
	Buttons [][2]string
}

func init() {
	if err := json.Unmarshal(data, &catalog); err != nil {
		panic(err)
	}
}

// Stylesheet returns the local stylesheet URL for a link element.
func Stylesheet() string { return catalog.CSS }

// Button selects trusted static markup. No recipient data is interpolated.
func Button(email, lang string) template.HTML {
	locale := 0
	if prefix, _, _ := strings.Cut(lang, "-"); strings.EqualFold(prefix, "ru") {
		locale = 1
	}
	email = strings.TrimSpace(email)
	user, domain, ok := strings.Cut(email, "@")
	if ok && user != "" && strings.IndexFunc(email, unicode.IsSpace) < 0 {
		if i, found := catalog.Domains[strings.ToLower(domain)]; found {
			return template.HTML(catalog.Buttons[i][locale])
		}
	}
	return template.HTML(catalog.Unknown[locale])
}

// Assets serves the embedded CSS and icons under /onetapinbox/.
func Assets() http.Handler {
	files, err := fs.Sub(assets, "src")
	if err != nil {
		panic(err)
	}
	handler := http.StripPrefix("/onetapinbox/", http.FileServer(http.FS(files)))
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Query().Get("v") != "" {
			w.Header().Set("Cache-Control", "public, max-age=31536000, immutable")
		}
		handler.ServeHTTP(w, r)
	})
}
