package main

import (
	"context"
	_ "embed"
	"encoding/base64"
	"encoding/json"
	"errors"
	"io"
	"log"
	"net/http"
	"net/url"
	"strings"
	"sync"
	"time"
)

//go:embed settings.html
var settingsPage []byte

// The ArtiMenu site addresses this program answers. Vercel previews of the project are allowed too.
var siteOrigins = []string{"https://artimenu-site.vercel.app"}

const previewPrefix, previewSuffix = "https://artimenu-site-", "-designerhamcos-projects.vercel.app"
const selfOrigin = "http://127.0.0.1:27183"

type pendingCard struct {
	ID          string `json:"id"`
	Cancel      bool   `json:"cancel"`
	Amount      int64  `json:"amount"`
	Installment int    `json:"installment"`
	ApprovalNo  string `json:"approvalNo,omitempty"`
	answer      chan bool
}

type App struct {
	dataDir string
	dev     bool
	server  *http.Server

	mu      sync.Mutex
	config  Config
	pending *pendingCard

	printBusy sync.Mutex
	cardBusy  sync.Mutex
}

func newApp(dataDir string, dev bool) *App {
	return &App{dataDir: dataDir, dev: dev, config: loadConfig(dataDir)}
}

func (app *App) currentConfig() Config {
	app.mu.Lock()
	defer app.mu.Unlock()
	return app.config
}

func (app *App) saveConfig() error {
	app.mu.Lock()
	defer app.mu.Unlock()
	return saveConfig(app.dataDir, app.config)
}

func (app *App) update(change func(*Config)) error {
	app.mu.Lock()
	defer app.mu.Unlock()
	change(&app.config)
	return saveConfig(app.dataDir, app.config)
}

func (app *App) setPendingCard(request CardRequest) *pendingCard {
	app.mu.Lock()
	defer app.mu.Unlock()
	app.pending = &pendingCard{ID: time.Now().Format("150405.000000"), Cancel: request.Cancel, Amount: request.Amount,
		Installment: request.Installment, ApprovalNo: request.ApprovalNo, answer: make(chan bool, 1)}
	return app.pending
}

func (app *App) clearPendingCard(id string) {
	app.mu.Lock()
	defer app.mu.Unlock()
	if app.pending != nil && app.pending.ID == id {
		app.pending = nil
	}
}

// siteOriginAllowed: the ArtiMenu site (and its previews); in dev, also the local dev server.
func (app *App) siteOriginAllowed(origin string) bool {
	if origin == "" {
		return false
	}
	for _, allowed := range siteOrigins {
		if origin == allowed {
			return true
		}
	}
	if strings.HasPrefix(origin, previewPrefix) && strings.HasSuffix(origin, previewSuffix) {
		middle := strings.TrimSuffix(strings.TrimPrefix(origin, previewPrefix), previewSuffix)
		if middle != "" && !strings.ContainsAny(middle, "./:") {
			return true
		}
	}
	for _, extra := range app.currentConfig().ExtraOrigins {
		if extra != "" && origin == strings.TrimRight(extra, "/") && strings.HasPrefix(extra, "https://") {
			return true
		}
	}
	if app.dev {
		if parsed, err := url.Parse(origin); err == nil && parsed.Scheme == "http" && (parsed.Hostname() == "localhost" || parsed.Hostname() == "127.0.0.1") && origin != selfOrigin {
			return true
		}
	}
	return false
}

// hostAllowed blocks DNS rebinding: requests must be addressed to this PC's loopback by name.
func hostAllowed(host string) bool {
	return host == "127.0.0.1:27183" || host == "localhost:27183"
}

func (app *App) routes() http.Handler {
	site := http.NewServeMux()
	site.HandleFunc("GET /v1/status", app.handleStatus)
	site.HandleFunc("POST /v1/print", app.handlePrint)
	site.HandleFunc("POST /v1/card/pay", app.handleCard(false))
	site.HandleFunc("POST /v1/card/cancel", app.handleCard(true))

	local := http.NewServeMux()
	local.HandleFunc("GET /{$}", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		w.Header().Set("Cache-Control", "no-store")
		w.Header().Set("Content-Security-Policy", "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; frame-ancestors 'none'")
		w.Header().Set("X-Frame-Options", "DENY")
		_, _ = w.Write(settingsPage)
	})
	local.HandleFunc("GET /api/state", app.handleState)
	local.HandleFunc("POST /api/printer", app.handleSetPrinter)
	local.HandleFunc("POST /api/printer/test", app.handleTestPrint)
	local.HandleFunc("POST /api/card", app.handleSetCard)
	local.HandleFunc("POST /api/card/answer", app.handleCardAnswer)
	local.HandleFunc("POST /api/autostart", app.handleAutostart)
	local.HandleFunc("POST /api/quit", app.handleQuit)

	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if !hostAllowed(r.Host) {
			http.Error(w, "forbidden", http.StatusForbidden)
			return
		}
		origin := r.Header.Get("Origin")
		if strings.HasPrefix(r.URL.Path, "/v1/") {
			if !app.siteOriginAllowed(origin) {
				http.Error(w, "forbidden", http.StatusForbidden)
				return
			}
			w.Header().Set("Access-Control-Allow-Origin", origin)
			w.Header().Set("Vary", "Origin")
			if r.Method == http.MethodOptions {
				// CORS preflight, plus Chrome's Private/Local Network Access opt-in for a public site calling this PC.
				w.Header().Set("Access-Control-Allow-Methods", "GET, POST")
				w.Header().Set("Access-Control-Allow-Headers", "Content-Type")
				w.Header().Set("Access-Control-Allow-Private-Network", "true")
				w.Header().Set("Access-Control-Max-Age", "600")
				w.WriteHeader(http.StatusNoContent)
				return
			}
			site.ServeHTTP(w, r)
			return
		}
		// The settings page and its API: only this program's own page. A POST also needs the custom header, which
		// another site cannot send without a preflight this program never allows.
		if origin != "" && origin != selfOrigin {
			http.Error(w, "forbidden", http.StatusForbidden)
			return
		}
		if r.Method == http.MethodPost && r.Header.Get("X-ArtiMenu-Connector") != "1" {
			http.Error(w, "forbidden", http.StatusForbidden)
			return
		}
		local.ServeHTTP(w, r)
	})
}

func writeJSON(w http.ResponseWriter, value any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.Header().Set("Cache-Control", "no-store")
	_ = json.NewEncoder(w).Encode(value)
}

func readJSON(r *http.Request, limit int64, into any) error {
	body, err := io.ReadAll(io.LimitReader(r.Body, limit+1))
	if err != nil {
		return err
	}
	if int64(len(body)) > limit {
		return errors.New("too large")
	}
	return json.Unmarshal(body, into)
}

// statusBody is what the site turns into printerInfo() / cardTerminalInfo() (lib/windows-connector.ts).
func (app *App) statusBody() map[string]any {
	config := app.currentConfig()
	printer := map[string]any{"configured": false}
	if config.Printer.configured(app.dev) {
		printer = map[string]any{"configured": true, "name": config.Printer.displayName(), "connection": config.Printer.connection()}
	}
	card := map[string]any{"configured": false}
	if provider := findCardProvider(config.Card.Provider); provider != nil {
		card = map[string]any{"configured": true, "provider": provider.ID, "name": provider.Name, "testMode": config.Card.TestMode, "installment": provider.Installment}
	}
	return map[string]any{"app": "artimenu-connector", "version": version, "printer": printer, "card": card}
}

func (app *App) handleStatus(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, app.statusBody())
}

// handlePrint: { "receipts": [base64 ESC/POS raster, …] } → { ok, message }.
func (app *App) handlePrint(w http.ResponseWriter, r *http.Request) {
	var body struct {
		Receipts []string `json:"receipts"`
	}
	if err := readJSON(r, 16<<20, &body); err != nil || len(body.Receipts) == 0 || len(body.Receipts) > 50 {
		writeJSON(w, map[string]any{"ok": false, "message": "인쇄할 영수증을 받지 못했어요."})
		return
	}
	receipts := make([][]byte, 0, len(body.Receipts))
	for _, encoded := range body.Receipts {
		data, err := base64.StdEncoding.DecodeString(encoded)
		if err != nil || len(data) == 0 {
			writeJSON(w, map[string]any{"ok": false, "message": "영수증 내용이 깨졌어요. 다시 인쇄해 주세요."})
			return
		}
		receipts = append(receipts, data)
	}
	app.printBusy.Lock()
	defer app.printBusy.Unlock()
	if err := sendToPrinter(app.currentConfig().Printer, app.dataDir, app.dev, receipts); err != nil {
		log.Printf("print failed: %v", err)
		writeJSON(w, map[string]any{"ok": false, "message": err.Error()})
		return
	}
	writeJSON(w, map[string]any{"ok": true})
}

func (app *App) handleCard(cancel bool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var request CardRequest
		if err := readJSON(r, 4096, &request); err != nil {
			writeJSON(w, cardFailure("결제 요청을 읽지 못했어요."))
			return
		}
		request.Cancel = cancel
		request.ApprovalNo = strings.TrimSpace(request.ApprovalNo)
		result := app.runCard(r.Context(), request)
		log.Printf("card cancel=%v amount=%d ok=%v code=%s", cancel, request.Amount, result.OK, result.Code)
		writeJSON(w, result)
	}
}

func (app *App) handleState(w http.ResponseWriter, r *http.Request) {
	config := app.currentConfig()
	providers := []map[string]any{}
	for _, provider := range cardProviderList() {
		providers = append(providers, map[string]any{"id": provider.ID, "name": provider.Name, "ready": provider.Ready})
	}
	app.mu.Lock()
	pending := app.pending
	app.mu.Unlock()
	writeJSON(w, map[string]any{
		"version": version, "dev": app.dev, "printer": config.Printer, "card": config.Card,
		"printers": listPrinters(), "cardProviders": providers, "autostart": autostartEnabled(), "pendingCard": pending,
	})
}

func (app *App) handleSetPrinter(w http.ResponseWriter, r *http.Request) {
	var printer PrinterConfig
	if err := readJSON(r, 4096, &printer); err != nil {
		writeJSON(w, map[string]any{"ok": false, "message": "설정을 읽지 못했어요."})
		return
	}
	printer, err := printer.validate(app.dev)
	if err == nil {
		err = app.update(func(c *Config) { c.Printer = printer })
	}
	if err != nil {
		writeJSON(w, map[string]any{"ok": false, "message": err.Error()})
		return
	}
	writeJSON(w, map[string]any{"ok": true})
}

func (app *App) handleTestPrint(w http.ResponseWriter, r *http.Request) {
	config := app.currentConfig().Printer
	app.printBusy.Lock()
	defer app.printBusy.Unlock()
	if err := sendToPrinter(config, app.dataDir, app.dev, [][]byte{testReceipt(config, app.dev)}); err != nil {
		writeJSON(w, map[string]any{"ok": false, "message": err.Error()})
		return
	}
	writeJSON(w, map[string]any{"ok": true})
}

func (app *App) handleSetCard(w http.ResponseWriter, r *http.Request) {
	var card CardConfig
	if err := readJSON(r, 4096, &card); err != nil {
		writeJSON(w, map[string]any{"ok": false, "message": "설정을 읽지 못했어요."})
		return
	}
	card, err := card.validate()
	if err == nil {
		err = app.update(func(c *Config) { c.Card = card })
	}
	if err != nil {
		writeJSON(w, map[string]any{"ok": false, "message": err.Error()})
		return
	}
	writeJSON(w, map[string]any{"ok": true})
}

// handleCardAnswer: the test terminal's 승인 / 거절 on the settings page.
func (app *App) handleCardAnswer(w http.ResponseWriter, r *http.Request) {
	var body struct {
		ID      string `json:"id"`
		Approve bool   `json:"approve"`
	}
	if err := readJSON(r, 1024, &body); err != nil {
		writeJSON(w, map[string]any{"ok": false})
		return
	}
	app.mu.Lock()
	pending := app.pending
	app.mu.Unlock()
	if pending == nil || pending.ID != body.ID {
		writeJSON(w, map[string]any{"ok": false, "message": "기다리는 결제가 없어요."})
		return
	}
	select {
	case pending.answer <- body.Approve:
	default:
	}
	writeJSON(w, map[string]any{"ok": true})
}

func (app *App) handleAutostart(w http.ResponseWriter, r *http.Request) {
	var body struct {
		On bool `json:"on"`
	}
	if err := readJSON(r, 256, &body); err != nil {
		writeJSON(w, map[string]any{"ok": false})
		return
	}
	if err := setAutostart(body.On); err != nil {
		writeJSON(w, map[string]any{"ok": false, "message": "자동 실행을 바꾸지 못했어요: " + err.Error()})
		return
	}
	writeJSON(w, map[string]any{"ok": true})
}

func (app *App) handleQuit(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, map[string]any{"ok": true})
	go func() {
		time.Sleep(200 * time.Millisecond)
		ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
		defer cancel()
		_ = app.server.Shutdown(ctx)
	}()
}
