package com.artimenu.app

import android.annotation.SuppressLint
import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Intent
import android.graphics.Bitmap
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.view.View
import android.view.WindowInsets
import android.view.WindowManager
import android.webkit.CookieManager
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.Toast

/**
 * The ArtiMenu site in a full-screen WebView, for a store's counter or kitchen tablet. Keeps the screen on, keeps
 * the sign-in, plays order sounds without a tap, and gives the site `window.ArtiMenuNative` for printing.
 */
class MainActivity : Activity() {
    private lateinit var webView: WebView
    private lateinit var bridge: NativeBridge
    private var fileCallback: ValueCallback<Array<Uri>>? = null
    /** The card payment waiting for the payment app's answer (one at a time). */
    private var cardJob: String? = null
    /** Whether [cardJob] is a cancel (취소) rather than a payment, for the wording of a missing answer. */
    private var cardCancel = false

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        cardJob = savedInstanceState?.getString(CARD_JOB)
        cardCancel = savedInstanceState?.getBoolean(CARD_CANCEL) ?: false
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG)

        webView = WebView(this)
        val root = FrameLayout(this)
        root.addView(webView, FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT))
        keepClearOfSystemBars(root)
        setContentView(root)

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            mediaPlaybackRequiresUserGesture = false
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            setSupportMultipleWindows(false)
            userAgentString = "$userAgentString ArtiMenuApp/${BuildConfig.VERSION_NAME}"
        }
        CookieManager.getInstance().apply {
            setAcceptCookie(true)
            setAcceptThirdPartyCookies(webView, true)
        }

        bridge = NativeBridge(this, webView)
        webView.addJavascriptInterface(bridge, "ArtiMenuNative")
        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val uri = request.url
                if (uri.scheme == "http" || uri.scheme == "https") return false
                openOutside(uri)
                return true
            }

            override fun onPageStarted(view: WebView, url: String?, favicon: Bitmap?) {
                bridge.trusted = isArtiMenu(url)
            }

            override fun doUpdateVisitedHistory(view: WebView, url: String?, isReload: Boolean) {
                bridge.trusted = isArtiMenu(url)
            }
        }
        webView.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(view: WebView, callback: ValueCallback<Array<Uri>>, params: FileChooserParams): Boolean {
                fileCallback?.onReceiveValue(null)
                fileCallback = callback
                return try {
                    startActivityForResult(params.createIntent(), FILE_REQUEST)
                    true
                } catch (error: ActivityNotFoundException) {
                    fileCallback = null
                    false
                }
            }
        }
        webView.setDownloadListener { url, _, _, _, _ ->
            val uri = Uri.parse(url)
            if (uri.scheme == "http" || uri.scheme == "https") openOutside(uri)
            else Toast.makeText(this, "앱에서는 파일을 받을 수 없어요. 브라우저에서 받아 주세요.", Toast.LENGTH_LONG).show()
        }

        if (savedInstanceState != null) webView.restoreState(savedInstanceState)
        else webView.loadUrl(startUrl())
    }

    /** The start page; debug builds may be pointed elsewhere with `adb shell am start ... -e url <address>`. */
    private fun startUrl(): String {
        val override = if (BuildConfig.DEBUG) intent?.getStringExtra("url") else null
        return override ?: BuildConfig.START_URL
    }

    private fun isArtiMenu(url: String?): Boolean {
        val host = url?.let { Uri.parse(it).host } ?: return false
        if (host == BuildConfig.APP_HOST) return true
        return BuildConfig.DEBUG && (host == "10.0.2.2" || host == "localhost" || host == "127.0.0.1")
    }

    private fun openOutside(uri: Uri) {
        try {
            startActivity(Intent(Intent.ACTION_VIEW, uri))
        } catch (error: ActivityNotFoundException) {
            Toast.makeText(this, "열 수 있는 앱이 없어요.", Toast.LENGTH_SHORT).show()
        }
    }

    override fun onResume() {
        super.onResume()
        webView.onResume()
        bridge.printerChanged()
    }

    override fun onPause() {
        // Only the page's media pauses; its timers keep running so orders still print while another app is in front.
        webView.onPause()
        super.onPause()
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        webView.saveState(outState)
        cardJob?.let { outState.putString(CARD_JOB, it) }
        outState.putBoolean(CARD_CANCEL, cardCancel)
    }

    /** Opens the chosen payment app (앱투앱) for [amount] won; the answer goes back to the page through the bridge. */
    fun startCardPayment(jobId: String, amount: Long, installment: Int = 0) = startCardJob(jobId, cancel = false) { config ->
        CardRequest.approvalQuery(amount, config, installment)
    }

    /** Cancels an earlier approval through the same payment app (KIS D2 with the original number and day). */
    fun startCardCancel(jobId: String, amount: Long, approvalNo: String, approvalDate: String) = startCardJob(jobId, cancel = true) { config ->
        CardRequest.cancelQuery(amount, config, approvalNo, approvalDate)
    }

    private fun startCardJob(jobId: String, cancel: Boolean, query: (CardTerminalConfig) -> String?) {
        val config = CardTerminalConfig.load(this)
        if (config == null) { bridge.answerCard(jobId, CardResult(false, "not-configured", "앱에서 카드 결제 연결을 먼저 해 주세요.")); return }
        if (cardJob != null) { bridge.answerCard(jobId, CardResult(false, "busy", "이미 결제 앱이 열려 있어요. 결제 앱 화면을 확인해 주세요.")); return }
        val request = query(config)
        if (request == null) { bridge.answerCard(jobId, CardResult(false, "invalid", "승인번호와 승인일을 확인해 주세요.")); return }
        val intent = try {
            CardRequest.intent(config.provider, request)
        } catch (error: Exception) {
            bridge.answerCard(jobId, CardResult(false, "invalid", "결제 요청을 만들지 못했어요.")); return
        }
        try {
            cardJob = jobId
            cardCancel = cancel
            startActivityForResult(intent, CARD_REQUEST)
        } catch (error: ActivityNotFoundException) {
            cardJob = null
            bridge.answerCard(jobId, CardResult(false, "not-installed", "${config.provider.name}이 이 기기에 없어요. 결제 앱을 먼저 설치해 주세요."))
        }
    }

    @Deprecated("Activity result for the file picker")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        if (requestCode == FILE_REQUEST) {
            fileCallback?.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultCode, data))
            fileCallback = null
            return
        }
        if (requestCode == CARD_REQUEST) {
            val job = cardJob ?: return
            cardJob = null
            val result = CardResult.fromIntent(data)
                ?: if (resultCode == RESULT_CANCELED) (if (cardCancel) CardResult.CANCEL_CLOSED else CardResult.CANCELLED)
                else CardResult(false, "unknown", if (cardCancel) "결제 앱의 답을 읽지 못했어요. 결제 앱에서 취소됐는지 꼭 확인해 주세요." else "결제 앱의 답을 읽지 못했어요. 결제 앱에서 승인됐는지 꼭 확인해 주세요.")
            bridge.answerCard(job, result)
            return
        }
        super.onActivityResult(requestCode, resultCode, data)
    }

    @Deprecated("Back goes back in the page history first")
    override fun onBackPressed() {
        if (webView.canGoBack()) webView.goBack() else super.onBackPressed()
    }

    override fun onDestroy() {
        webView.destroy()
        super.onDestroy()
    }

    companion object {
        private const val FILE_REQUEST = 1
        private const val CARD_REQUEST = 3000
        private const val CARD_JOB = "cardJob"
        private const val CARD_CANCEL = "cardCancel"

        /** Android 15 draws apps under the status and navigation bars: keep [root] clear of them and the keyboard. */
        fun keepClearOfSystemBars(root: View) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                root.setOnApplyWindowInsetsListener { view, insets ->
                    val bars = insets.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.ime())
                    view.setPadding(bars.left, bars.top, bars.right, bars.bottom)
                    WindowInsets.CONSUMED
                }
            } else {
                root.fitsSystemWindows = true
            }
        }
    }
}
