package main

import (
	"bytes"
	"encoding/base64"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func request(t *testing.T, app *App, method, path, origin, body string, headers map[string]string) *httptest.ResponseRecorder {
	t.Helper()
	r := httptest.NewRequest(method, "http://127.0.0.1:27183"+path, strings.NewReader(body))
	r.Host = "127.0.0.1:27183"
	if origin != "" {
		r.Header.Set("Origin", origin)
	}
	for k, v := range headers {
		r.Header.Set(k, v)
	}
	w := httptest.NewRecorder()
	app.routes().ServeHTTP(w, r)
	return w
}

func TestSiteOrigins(t *testing.T) {
	app := newApp(t.TempDir(), false)
	allowed := []string{"https://artimenu-site.vercel.app", "https://artimenu-site-abc123-designerhamcos-projects.vercel.app"}
	refused := []string{"", "https://evil.example", "https://artimenu-site.vercel.app.evil.com", "http://artimenu-site.vercel.app",
		"https://artimenu-site-x.y-designerhamcos-projects.vercel.app", "http://localhost:3418", selfOrigin}
	for _, origin := range allowed {
		if !app.siteOriginAllowed(origin) {
			t.Errorf("should allow %q", origin)
		}
	}
	for _, origin := range refused {
		if app.siteOriginAllowed(origin) {
			t.Errorf("should refuse %q", origin)
		}
	}
	dev := newApp(t.TempDir(), true)
	if !dev.siteOriginAllowed("http://localhost:3418") || dev.siteOriginAllowed(selfOrigin) {
		t.Error("dev should allow the local dev server but not its own page")
	}
}

func TestSiteRequestsNeedTheSiteOrigin(t *testing.T) {
	app := newApp(t.TempDir(), false)
	if w := request(t, app, "GET", "/v1/status", "https://evil.example", "", nil); w.Code != http.StatusForbidden {
		t.Fatalf("other site: %d", w.Code)
	}
	w := request(t, app, "OPTIONS", "/v1/print", "https://artimenu-site.vercel.app", "", nil)
	if w.Code != http.StatusNoContent || w.Header().Get("Access-Control-Allow-Private-Network") != "true" || w.Header().Get("Access-Control-Allow-Origin") != "https://artimenu-site.vercel.app" {
		t.Fatalf("preflight: %d %v", w.Code, w.Header())
	}
	w = request(t, app, "GET", "/v1/status", "https://artimenu-site.vercel.app", "", nil)
	var status struct {
		App     string         `json:"app"`
		Printer map[string]any `json:"printer"`
	}
	_ = json.Unmarshal(w.Body.Bytes(), &status)
	if status.App != "artimenu-connector" || status.Printer["configured"] != false {
		t.Fatalf("status: %s", w.Body.String())
	}
}

func TestWrongHostIsRefused(t *testing.T) {
	app := newApp(t.TempDir(), false)
	r := httptest.NewRequest("GET", "http://evil.example:27183/v1/status", nil)
	r.Header.Set("Origin", "https://artimenu-site.vercel.app")
	w := httptest.NewRecorder()
	app.routes().ServeHTTP(w, r)
	if w.Code != http.StatusForbidden {
		t.Fatalf("rebinding host: %d", w.Code)
	}
}

func TestSettingsApiNeedsOwnPage(t *testing.T) {
	app := newApp(t.TempDir(), false)
	body := `{"kind":"network","host":"192.168.0.10","port":9100}`
	if w := request(t, app, "POST", "/api/printer", "https://artimenu-site.vercel.app", body, map[string]string{"X-ArtiMenu-Connector": "1"}); w.Code != http.StatusForbidden {
		t.Fatalf("site changing settings: %d", w.Code)
	}
	if w := request(t, app, "POST", "/api/printer", "", body, nil); w.Code != http.StatusForbidden {
		t.Fatalf("missing header: %d", w.Code)
	}
	w := request(t, app, "POST", "/api/printer", selfOrigin, body, map[string]string{"X-ArtiMenu-Connector": "1"})
	if !strings.Contains(w.Body.String(), `"ok":true`) || app.currentConfig().Printer.Host != "192.168.0.10" {
		t.Fatalf("own page: %s", w.Body.String())
	}
}

func TestPrinterValidate(t *testing.T) {
	if _, err := (PrinterConfig{Kind: "network", Host: "not-an-ip"}).validate(false); err == nil {
		t.Error("bad ip accepted")
	}
	p, err := (PrinterConfig{Kind: "network", Host: " 10.0.0.5 "}).validate(false)
	if err != nil || p.Port != 9100 || p.Host != "10.0.0.5" {
		t.Errorf("default port: %+v %v", p, err)
	}
	if _, err := (PrinterConfig{Kind: "file"}).validate(false); err == nil {
		t.Error("file printer outside dev")
	}
}

func TestPrintWritesReceiptsWithCuts(t *testing.T) {
	dir := t.TempDir()
	app := newApp(dir, true)
	app.config.Printer = PrinterConfig{Kind: "file"}
	receipts := []string{base64.StdEncoding.EncodeToString([]byte("A")), base64.StdEncoding.EncodeToString([]byte("B"))}
	raw, _ := json.Marshal(map[string]any{"receipts": receipts})
	w := request(t, app, "POST", "/v1/print", "http://localhost:3418", string(raw), nil)
	if !strings.Contains(w.Body.String(), `"ok":true`) {
		t.Fatalf("print: %s", w.Body.String())
	}
	files, _ := filepath.Glob(filepath.Join(dir, "prints", "*.bin"))
	if len(files) != 1 {
		t.Fatalf("files: %v", files)
	}
	data, _ := os.ReadFile(files[0])
	want := append(append(append(append(append([]byte{}, escInit...), 'A'), escFeedAndCut...), 'B'), escFeedAndCut...)
	if !bytes.Equal(data, want) {
		t.Fatalf("bytes: %v", data)
	}
}

func TestPrintWithoutPrinter(t *testing.T) {
	app := newApp(t.TempDir(), false)
	raw, _ := json.Marshal(map[string]any{"receipts": []string{base64.StdEncoding.EncodeToString([]byte("A"))}})
	w := request(t, app, "POST", "/v1/print", "https://artimenu-site.vercel.app", string(raw), nil)
	if !strings.Contains(w.Body.String(), "아직 고르지 않았어요") {
		t.Fatalf("no printer: %s", w.Body.String())
	}
}

func TestCardRequests(t *testing.T) {
	cases := []struct {
		request CardRequest
		ok      bool
	}{
		{CardRequest{Amount: 15000}, true},
		{CardRequest{Amount: 0}, false},
		{CardRequest{Amount: 60000, Installment: 3}, true},
		{CardRequest{Amount: 40000, Installment: 3}, false},
		{CardRequest{Amount: 60000, Installment: 1}, false},
		{CardRequest{Amount: 15000, Cancel: true, ApprovalNo: "12345678", ApprovalDate: "261217"}, true},
		{CardRequest{Amount: 15000, Cancel: true, ApprovalNo: "12345678", ApprovalDate: "20261217"}, false},
	}
	for _, c := range cases {
		if err := checkCardRequest(c.request); (err == nil) != c.ok {
			t.Errorf("%+v: %v", c.request, err)
		}
	}
	app := newApp(t.TempDir(), false)
	w := request(t, app, "POST", "/v1/card/pay", "https://artimenu-site.vercel.app", `{"amount":15000}`, nil)
	if !strings.Contains(w.Body.String(), "연결되어 있지 않아요") {
		t.Fatalf("no terminal: %s", w.Body.String())
	}
	if _, err := (CardConfig{Provider: "kis"}).validate(); err == nil {
		t.Error("kis is not ready yet")
	}
}
