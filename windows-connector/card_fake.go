//go:build fakevan

package main

// A stand-in card terminal for test builds only (go build -tags fakevan), like android/fakevan: each payment or
// cancel waits on the connector's settings page, where 승인 / 거절 plays the customer at the terminal.

import (
	"context"
	"fmt"
	"math/rand"
	"time"
)

func init() {
	registerCardProvider(&cardProvider{ID: "fake", Name: "시험용 가짜 단말기", Ready: true, Installment: true, Pay: payWithFakeTerminal})
}

func payWithFakeTerminal(ctx context.Context, app *App, _ CardConfig, request CardRequest) CardResult {
	pending := app.setPendingCard(request)
	defer app.clearPendingCard(pending.ID)
	select {
	case approve := <-pending.answer:
		if !approve {
			return CardResult{OK: false, Code: "8000", Message: "단말기에서 결제를 취소했어요."}
		}
	case <-ctx.Done():
		return CardResult{OK: false, Code: "timeout", Message: "단말기가 응답하지 않아요."}
	}
	now := time.Now()
	result := CardResult{OK: true, Code: "0000", Amount: request.Amount, CardName: "시험카드", ApprovalDate: now.Format("060102")}
	result.ApprovalNo = fmt.Sprintf("%08d", rand.Intn(100_000_000))
	if request.Cancel {
		result.Message = "취소 승인"
		return result
	}
	result.Message = "정상 승인"
	result.Installment = fmt.Sprintf("%02d", request.Installment)
	return result
}
