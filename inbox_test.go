package onetapinbox

import (
	"net/http/httptest"
	"regexp"
	"strings"
	"testing"
)

func TestButton(t *testing.T) {
	handler := Assets()
	src := regexp.MustCompile(`src="([^"]+)"`)
	for domain, i := range catalog.Domains {
		for j, lang := range []string{"en", "ru-RU"} {
			html := string(Button(" private@"+strings.ToUpper(domain)+" ", lang))
			if html != catalog.Buttons[i][j] || strings.Contains(html, "private") {
				t.Fatal(domain)
			}
			for _, url := range []string{Stylesheet(), src.FindStringSubmatch(html)[1]} {
				w := httptest.NewRecorder()
				handler.ServeHTTP(w, httptest.NewRequest("GET", url, nil))
				if w.Code != 200 || w.Body.Len() == 0 || w.Header().Get("Cache-Control") == "" {
					t.Fatal(url)
				}
			}
		}
	}
	for _, bad := range []string{"a@@gmail.com", "a@unknown.test", "@gmail.com", "a b@gmail.com"} {
		if string(Button(bad, "en")) != catalog.Unknown[0] {
			t.Fatal(bad)
		}
	}
}
