package main

import (
	"context"
	"errors"
	"sort"
	"strings"
	"sync"
	"time"
)

// CardRequest is a payment (or, with Cancel, the cancel of an earlier approval) asked by the site.
// The JSON matches what lib/native-app.ts sends the Android app: { amount, installment } / { amount, approvalNo, approvalDate }.
type CardRequest struct {
	Amount       int64  `json:"amount"`
	Installment  int    `json:"installment,omitempty"`
	ApprovalNo   string `json:"approvalNo,omitempty"`
	ApprovalDate string `json:"approvalDate,omitempty"`
	Cancel       bool   `json:"-"`
}

// CardResult matches the Android app's CardResult.toJson (the site reads it with readNativeCardAnswer).
type CardResult struct {
	OK           bool   `json:"ok"`
	Code         string `json:"code"`
	Message      string `json:"message"`
	ApprovalNo   string `json:"approvalNo"`
	ApprovalDate string `json:"approvalDate"`
	CardName     string `json:"cardName"`
	Amount       int64  `json:"amount"`
	Installment  string `json:"installment"`
}

func cardFailure(message string) CardResult {
	return CardResult{OK: false, Code: "error", Message: message}
}

// cardProvider is one way to reach a card terminal (a VAN's Windows program). Providers whose Windows interface
// is not built yet are listed as ready=false so the settings page can show them as 준비 중.
type cardProvider struct {
	ID          string
	Name        string
	Ready       bool
	Installment bool
	Pay         func(ctx context.Context, app *App, config CardConfig, request CardRequest) CardResult
}

var (
	cardProvidersMu sync.Mutex
	cardProviders   = map[string]*cardProvider{
		// KIS정보통신's Windows agent: its interface comes with the VAN contract (docs/windows-connector.md).
		"kis": {ID: "kis", Name: "KIS정보통신", Ready: false},
	}
)

func registerCardProvider(provider *cardProvider) {
	cardProvidersMu.Lock()
	defer cardProvidersMu.Unlock()
	cardProviders[provider.ID] = provider
}

func cardProviderList() []*cardProvider {
	cardProvidersMu.Lock()
	defer cardProvidersMu.Unlock()
	list := make([]*cardProvider, 0, len(cardProviders))
	for _, provider := range cardProviders {
		list = append(list, provider)
	}
	sort.Slice(list, func(i, j int) bool { return list[i].ID < list[j].ID })
	return list
}

func findCardProvider(id string) *cardProvider {
	cardProvidersMu.Lock()
	defer cardProvidersMu.Unlock()
	provider := cardProviders[id]
	if provider == nil || !provider.Ready {
		return nil
	}
	return provider
}

func (c CardConfig) validate() (CardConfig, error) {
	c.CatID = strings.TrimSpace(c.CatID)
	if c.Provider == "" {
		return CardConfig{}, nil
	}
	if findCardProvider(c.Provider) == nil {
		return c, errors.New("이 결제사는 아직 연결할 수 없어요.")
	}
	if len(c.CatID) > 20 {
		return c, errors.New("단말기 번호(CAT ID)를 확인해 주세요.")
	}
	// Only the stand-in terminal is a test; a real VAN's test merchant mode comes with its interface.
	c.TestMode = c.Provider == "fake"
	return c, nil
}

// checkCardRequest mirrors the site's checks (lib/native-app.ts) so a bad request never reaches the terminal.
func checkCardRequest(request CardRequest) error {
	if request.Amount <= 0 || request.Amount > 100_000_000 {
		return errors.New("결제할 금액이 없어요.")
	}
	if request.Cancel {
		if request.ApprovalNo == "" || len(request.ApprovalNo) > 20 {
			return errors.New("승인번호를 확인해 주세요.")
		}
		if len(request.ApprovalDate) != 6 {
			return errors.New("승인일을 확인해 주세요.")
		}
		return nil
	}
	if request.Installment != 0 && (request.Installment < 2 || request.Installment > 12 || request.Amount < 50_000) {
		return errors.New("할부는 5만 원 이상에서 2~12개월로 골라 주세요.")
	}
	return nil
}

// runCard sends one request to the configured terminal. The terminal takes one customer at a time.
func (app *App) runCard(ctx context.Context, request CardRequest) CardResult {
	if err := checkCardRequest(request); err != nil {
		return cardFailure(err.Error())
	}
	config := app.currentConfig().Card
	provider := findCardProvider(config.Provider)
	if provider == nil {
		return cardFailure("연결 프로그램에 카드 단말기가 연결되어 있지 않아요.")
	}
	if !app.cardBusy.TryLock() {
		return cardFailure("카드 단말기가 다른 결제를 처리하고 있어요. 끝난 뒤 다시 눌러 주세요.")
	}
	defer app.cardBusy.Unlock()
	ctx, cancel := context.WithTimeout(ctx, 5*time.Minute)
	defer cancel()
	return provider.Pay(ctx, app, config, request)
}
