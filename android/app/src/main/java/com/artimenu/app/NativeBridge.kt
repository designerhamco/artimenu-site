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

    private fun answer(jobId: String, failure: String?) {
        val detail = JSONObject().put("jobId", jobId).put("ok", failure == null)
        if (failure != null) detail.put("message", failure)
        dispatch("artimenu-native-print", detail.toString())
    }

    /** Tells the page that the printer may have changed (back from 프린터 설정). */
    fun printerChanged() = dispatch("artimenu-native-printer-changed", "null")

    private fun dispatch(event: String, detailJson: String) {
        activity.runOnUiThread {
            webView.evaluateJavascript("window.dispatchEvent(new CustomEvent('$event', { detail: $detailJson }));", null)
        }
    }
}
