//go:build fakevan

package main

import (
	"encoding/json"
	"strings"
	"testing"
	"time"
)

func TestFakeTerminalWaitsForTheAnswer(t *testing.T) {
	app := newApp(t.TempDir(), true)
	app.config.Card = CardConfig{Provider: "fake"}
	done := make(chan string, 1)
	go func() {
		done <- request(t, app, "POST", "/v1/card/pay", "http://localhost:3418", `{"amount":52000,"installment":3}`, nil).Body.String()
	}()
	var pending *pendingCard
	for i := 0; i < 100 && pending == nil; i++ {
		time.Sleep(10 * time.Millisecond)
		app.mu.Lock()
		pending = app.pending
		app.mu.Unlock()
	}
	if pending == nil || pending.Amount != 52000 || pending.Installment != 3 {
		t.Fatalf("pending: %+v", pending)
	}
	// A second payment while the terminal is busy is refused.
	if body := request(t, app, "POST", "/v1/card/pay", "http://localhost:3418", `{"amount":1000}`, nil).Body.String(); !strings.Contains(body, "다른 결제") {
		t.Fatalf("busy: %s", body)
	}
	request(t, app, "POST", "/api/card/answer", "", `{"id":"`+pending.ID+`","approve":true}`, map[string]string{"X-ArtiMenu-Connector": "1"})
	var result CardResult
	_ = json.Unmarshal([]byte(<-done), &result)
	if !result.OK || result.Amount != 52000 || result.Installment != "03" || len(result.ApprovalNo) != 8 || len(result.ApprovalDate) != 6 {
		t.Fatalf("result: %+v", result)
	}
}
