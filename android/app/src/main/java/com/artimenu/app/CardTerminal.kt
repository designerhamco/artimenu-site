package com.artimenu.app

import android.content.Context
import android.content.Intent
import org.json.JSONObject

/**
 * Card payment through a VAN company's payment app on the same device (앱투앱). The ArtiMenu app opens the payment
 * app with the amount and reads the approval back. Only KIS is wired so far, from its public Android agent guide
 * (kisdevice.gitbook.io: IntentURL sample + credit spec, 2026-12-16). The guide does not say how the answer comes
 * back, so [CardResult.from] reads the documented `out*` names as activity-result extras (and as a query string or
 * JSON in one extra); check this against KIS's full guide before a real store uses it.
 */
object CardTerminals {
    data class Provider(val key: String, val name: String, val packageName: String, val action: String, val scheme: String)

    val KIS = Provider("kis", "KIS 결제 앱", "kr.co.kisvan.andagent", "kr.co.kisvan.andagent.inapp", "kisagent")

    /** Debug builds only: android/fakevan, a stand-in that answers like the KIS app, for trying the flow without a VAN. */
    val FAKE = Provider("fake", "시험용 가짜 결제 앱", "com.artimenu.fakevan", "com.artimenu.fakevan.inapp", "artimenufake")

    fun all(): List<Provider> = if (BuildConfig.DEBUG) listOf(KIS, FAKE) else listOf(KIS)

    fun find(key: String?): Provider? = all().firstOrNull { it.key == key }
}

data class CardTerminalConfig(val provider: CardTerminals.Provider, val catId: String, val testMode: Boolean) {
    fun toInfoJson(): String = JSONObject()
        .put("configured", true)
        .put("provider", provider.key)
        .put("name", provider.name)
        .put("testMode", testMode)
        .put("installment", true)
        .toString()

    companion object {
        const val NOT_CONFIGURED = "{\"configured\":false}"
        private const val FILE = "card_terminal"

        fun load(context: Context): CardTerminalConfig? {
            val prefs = context.getSharedPreferences(FILE, Context.MODE_PRIVATE)
            val provider = CardTerminals.find(prefs.getString("provider", null)) ?: return null
            return CardTerminalConfig(provider, prefs.getString("catId", "") ?: "", prefs.getBoolean("testMode", true))
        }

        fun save(context: Context, config: CardTerminalConfig) {
            context.getSharedPreferences(FILE, Context.MODE_PRIVATE).edit()
                .putString("provider", config.provider.key)
                .putString("catId", config.catId)
                .putBoolean("testMode", config.testMode)
                .apply()
        }

        fun clear(context: Context) {
            context.getSharedPreferences(FILE, Context.MODE_PRIVATE).edit().clear().apply()
        }
    }
}

/** The request the payment app gets, as KIS's `key=value&…` query (KisvanSpec request fields). */
object CardRequest {
    /** VAT inside a tax-included amount: amount − round(amount ÷ 1.1). */
    fun vatOf(amount: Long): Long = amount - Math.round(amount * 10.0 / 11.0)

    /** 할부 (0.3.1): 0 = 일시불, otherwise 2–12 months and only from 50,000원 (Korean card rule). */
    fun isValidInstallment(months: Int, amount: Long): Boolean = months == 0 || (months in 2..12 && amount >= INSTALLMENT_MIN_AMOUNT)

    const val INSTALLMENT_MIN_AMOUNT = 50_000L

    fun approvalQuery(amount: Long, config: CardTerminalConfig, installmentMonths: Int = 0): String =
        query(baseFields(amount, config, "D1") + ("inInstallment" to installmentMonths.coerceIn(0, 99).toString().padStart(2, '0')))

    /**
     * Cancels an earlier credit approval (KIS credit spec: inTranCode D2 with the original approval number and the
     * original approval day as YYMMDD). [approvalDate] may be YYYYMMDD or YYMMDD; anything else gives null.
     */
    fun cancelQuery(amount: Long, config: CardTerminalConfig, approvalNo: String, approvalDate: String): String? {
        val day = cancelDate(approvalDate) ?: return null
        val number = approvalNo.trim()
        if (number.isEmpty() || number.length > 20 || !number.all { it.isLetterOrDigit() && it.code < 128 }) return null
        return query(baseFields(amount, config, "D2") + listOf("inInstallment" to "00", "inOrgAuthNo" to number, "inOrgAuthDate" to day))
    }

    /** YYYYMMDD or YYMMDD (digits only) → YYMMDD. */
    fun cancelDate(raw: String): String? {
        val digits = raw.filter { it.isDigit() }
        return when (digits.length) { 8 -> digits.substring(2); 6 -> digits; else -> null }
    }

    private fun baseFields(amount: Long, config: CardTerminalConfig, tranCode: String): List<Pair<String, String>> = listOf(
        "inTestMode" to if (config.testMode) "Y" else "N",
        "inFullScreenMode" to "N",
        "inTranCode" to tranCode,
        "inResultType" to "0",
        "inCatId" to config.catId,
        "inTotAmt" to amount.toString(),
        "inVatAmt" to vatOf(amount).toString(),
        "inSvcAmt" to "0",
    )

    private fun query(fields: List<Pair<String, String>>): String =
        fields.joinToString("&") { (key, value) -> "$key=${java.net.URLEncoder.encode(value, "UTF-8")}" }

    fun intentUri(provider: CardTerminals.Provider, query: String): String =
        "intent://start?$query#Intent;scheme=${provider.scheme};action=${provider.action};package=${provider.packageName};end"

    fun intent(provider: CardTerminals.Provider, query: String): Intent =
        Intent.parseUri(intentUri(provider, query), Intent.URI_INTENT_SCHEME).apply {
            selector = null
            component = null
            `package` = provider.packageName
        }
}

/** What came back from the payment app. [ok] only with reply code 0000 and an approval number. */
data class CardResult(
    val ok: Boolean,
    val code: String,
    val message: String,
    val approvalNo: String = "",
    val approvalDate: String = "",
    val cardName: String = "",
    val amount: Long = 0,
    val installment: String = "",
) {
    fun toJson(jobId: String): String = JSONObject()
        .put("jobId", jobId)
        .put("ok", ok)
        .put("code", code)
        .put("message", message)
        .put("approvalNo", approvalNo)
        .put("approvalDate", approvalDate)
        .put("cardName", cardName)
        .put("amount", amount)
        .put("installment", installment)
        .toString()

    companion object {
        val CANCELLED = CardResult(false, "cancelled", "결제를 취소했어요.")
        val CANCEL_CLOSED = CardResult(false, "cancelled", "결제 앱을 닫아 카드 취소를 하지 않았어요.")

        /** [values] = the `out*` fields however they came (extras, a query string or JSON). */
        fun from(values: Map<String, String>): CardResult {
            val code = values["outReplyCode"].orEmpty()
            val approvalNo = values["outAuthNo"].orEmpty().trim()
            val ok = code == "0000" && approvalNo.isNotEmpty()
            val message = listOf(values["outReplyMsg1"], values["outReplyMsg2"]).mapNotNull { it?.trim() }.filter { it.isNotEmpty() }
                .joinToString(" · ").ifEmpty { if (ok) "승인" else "결제가 승인되지 않았어요." }
            return CardResult(
                ok = ok,
                code = code.ifEmpty { "unknown" },
                message = message,
                approvalNo = approvalNo,
                approvalDate = values["outAuthDate"].orEmpty(),
                cardName = (values["outIssuerName"] ?: values["outAccepterName"]).orEmpty().trim(),
                amount = values["outTotAmt"]?.trim()?.toLongOrNull() ?: 0,
                installment = values["outInstallment"].orEmpty(),
            )
        }

        /** Reads the activity result: each `out*` extra, or one extra holding them as JSON or `key=value&…`. */
        fun fromIntent(data: Intent?): CardResult? {
            val extras = data?.extras ?: return null
            val values = mutableMapOf<String, String>()
            for (key in extras.keySet()) {
                val value = extras.get(key)?.toString() ?: continue
                if (key.startsWith("out")) values[key] = value
                else if (values.isEmpty()) values.putAll(parseBundle(value))
            }
            data.data?.let { uri -> uri.queryParameterNames.filter { it.startsWith("out") }.forEach { values.putIfAbsent(it, uri.getQueryParameter(it).orEmpty()) } }
            return if (values.containsKey("outReplyCode")) from(values) else null
        }

        fun parseBundle(raw: String): Map<String, String> {
            val text = raw.trim()
            if (text.startsWith("{")) {
                return try {
                    val json = JSONObject(text)
                    json.keys().asSequence().filter { it.startsWith("out") }.associateWith { json.optString(it) }
                } catch (error: Exception) { emptyMap() }
            }
            if (!text.contains("outReplyCode=")) return emptyMap()
            return text.split("&").mapNotNull { part ->
                val at = part.indexOf('=')
                if (at <= 0) null else part.substring(0, at) to java.net.URLDecoder.decode(part.substring(at + 1), "UTF-8")
            }.filter { it.first.startsWith("out") }.toMap()
        }
    }
}
