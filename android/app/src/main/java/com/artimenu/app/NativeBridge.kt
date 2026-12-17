package com.artimenu.app

import android.app.Activity
import android.content.Intent
import android.webkit.JavascriptInterface
import android.webkit.WebView
import org.json.JSONArray
import org.json.JSONObject

/**
 * `window.ArtiMenuNative` for the ArtiMenu site (lib/native-app.ts on the web side). Only answers while the WebView
 * shows the ArtiMenu site itself ([trusted], set by MainActivity on every page), so a page reached through a login
 * or another link cannot print or read printer details.
 */
class NativeBridge(private val activity: Activity, private val webView: WebView) {
    @Volatile var trusted: Boolean = false

    @JavascriptInterface
    fun version(): String = if (trusted) BuildConfig.VERSION_NAME else ""

    @JavascriptInterface
    fun printerInfo(): String {
        if (!trusted) return PrinterConfig.NOT_CONFIGURED
        return PrinterConfig.load(activity)?.toInfoJson() ?: PrinterConfig.NOT_CONFIGURED
    }

    @JavascriptInterface
    fun print(jobId: String, documents: String) {
        if (!trusted) return
        val parsed = try { JSONArray(documents) } catch (error: Exception) { null }
        if (parsed == null) { answer(jobId, "인쇄할 내용을 읽지 못했어요."); return }
        PrintJobs.print(activity, parsed) { failure -> answer(jobId, failure) }
    }

    @JavascriptInterface
    fun openPrinterSettings() {
        if (!trusted) return
        activity.runOnUiThread { activity.startActivity(Intent(activity, PrinterSettingsActivity::class.java)) }
    }

    /** `{ "configured": true, "provider": "kis", "name": "KIS 결제 앱", "testMode": true }` or `{ "configured": false }`. */
    @JavascriptInterface
    fun cardTerminalInfo(): String {
        if (!trusted) return CardTerminalConfig.NOT_CONFIGURED
        return CardTerminalConfig.load(activity)?.toInfoJson() ?: CardTerminalConfig.NOT_CONFIGURED
    }

    /**
     * [request] = `{ "amount": 15000, "installment": 3 }` (installment: months, 0 or missing = 일시불, else 2–12; 0.3.1+).
     * Answers with an `artimenu-native-card` event (CardResult.toJson).
     */
    @JavascriptInterface
    fun payByCard(jobId: String, request: String) {
        if (!trusted) return
        val json = try { JSONObject(request) } catch (error: Exception) { null }
        val amount = json?.optLong("amount", 0) ?: 0L
        val installment = json?.optInt("installment", 0) ?: 0
        if (amount <= 0) { answerCard(jobId, CardResult(false, "invalid", "결제할 금액이 없어요.")); return }
        if (!CardRequest.isValidInstallment(installment, amount)) { answerCard(jobId, CardResult(false, "invalid", "할부는 5만 원 이상에서 2~12개월로 골라 주세요.")); return }
        activity.runOnUiThread { (activity as? MainActivity)?.startCardPayment(jobId, amount, installment) }
    }

    /**
     * [request] = `{ "amount": 15000, "approvalNo": "12345678", "approvalDate": "261217" }`: cancels that approval
     * through the same payment app. Answers with the same `artimenu-native-card` event.
     */
    @JavascriptInterface
    fun cancelCardPayment(jobId: String, request: String) {
        if (!trusted) return
        val json = try { JSONObject(request) } catch (error: Exception) { null }
        val amount = json?.optLong("amount", 0) ?: 0
        val approvalNo = json?.optString("approvalNo").orEmpty()
        val approvalDate = json?.optString("approvalDate").orEmpty()
        if (amount <= 0) { answerCard(jobId, CardResult(false, "invalid", "취소할 금액이 없어요.")); return }
        activity.runOnUiThread { (activity as? MainActivity)?.startCardCancel(jobId, amount, approvalNo, approvalDate) }
    }

    @JavascriptInterface
    fun openCardTerminalSettings() {
        if (!trusted) return
        activity.runOnUiThread { activity.startActivity(Intent(activity, CardTerminalSettingsActivity::class.java)) }
    }

    fun answerCard(jobId: String, result: CardResult) = dispatch("artimenu-native-card", result.toJson(jobId))

    private fun answer(jobId: String, failure: String?) {
        val detail = JSONObject().put("jobId", jobId).put("ok", failure == null)
        if (failure != null) detail.put("message", failure)
        dispatch("artimenu-native-print", detail.toString())
    }

    /** Tells the page that the printer or card terminal may have changed (back from 프린터 설정 · 카드 결제 연결). */
    fun printerChanged() = dispatch("artimenu-native-printer-changed", "null")

    private fun dispatch(event: String, detailJson: String) {
        activity.runOnUiThread {
            webView.evaluateJavascript("window.dispatchEvent(new CustomEvent('$event', { detail: $detailJson }));", null)
        }
    }
}
