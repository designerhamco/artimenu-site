package com.artimenu.fakevan

import android.app.Activity
import android.content.Intent
import android.graphics.Typeface
import android.os.Bundle
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import kotlin.random.Random

/**
 * Answers like a VAN payment app (KIS credit spec field names) so the ArtiMenu app's card payment can be tried
 * without a VAN contract. 승인 returns code 0000 with an approval number, 거절 a declined answer, back = cancelled.
 */
class FakePayActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val query = intent.data
        val amount = query?.getQueryParameter("inTotAmt")?.toLongOrNull() ?: 0
        // D1 = 신용 승인, D2 = 신용 취소 (with inOrgAuthNo · inOrgAuthDate), as in KIS's credit spec.
        val cancel = query?.getQueryParameter("inTranCode") == "D2"
        val padding = (24 * resources.displayMetrics.density).toInt()
        val column = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(padding, padding, padding, padding)
        }
        column.addView(TextView(this).apply { text = if (cancel) "가짜 결제 앱 (시험용) · 승인 취소" else "가짜 결제 앱 (시험용)"; textSize = 20f; setTypeface(typeface, Typeface.BOLD) })
        column.addView(TextView(this).apply { text = "%,d원".format(amount); textSize = 32f; setTypeface(typeface, Typeface.BOLD) })
        column.addView(TextView(this).apply {
            text = "부가세 ${query?.getQueryParameter("inVatAmt")}원 · 단말기 ${query?.getQueryParameter("inCatId")} · 시험 서버 ${query?.getQueryParameter("inTestMode")}"
            textSize = 14f
        })
        val installment = query?.getQueryParameter("inInstallment").orEmpty().ifEmpty { "00" }
        if (!cancel) column.addView(TextView(this).apply {
            text = if (installment == "00") "일시불" else "할부 ${installment.toInt()}개월"
            textSize = 18f
        })
        if (cancel) column.addView(TextView(this).apply {
            text = "원 승인번호 ${query?.getQueryParameter("inOrgAuthNo")} · 원 승인일 ${query?.getQueryParameter("inOrgAuthDate")}"
            textSize = 14f
        })
        column.addView(Button(this).apply { text = if (cancel) "취소 승인" else "승인"; setOnClickListener { approve(amount, cancel, installment) } })
        column.addView(Button(this).apply { text = if (cancel) "거절 (원거래 없음)" else "거절 (한도 초과)"; setOnClickListener { decline(cancel) } })
        column.addView(Button(this).apply { text = "닫기 (손님이 취소)"; setOnClickListener { setResult(RESULT_CANCELED); finish() } })
        setContentView(column)
    }

    private fun approve(amount: Long, cancel: Boolean, installment: String) {
        val data = Intent()
            .putExtra("outReplyCode", "0000")
            .putExtra("outReplyMsg1", if (cancel) "취소" else "승인")
            .putExtra("outAuthNo", Random.nextInt(10_000_000, 99_999_999).toString())
            .putExtra("outAuthDate", SimpleDateFormat("yyyyMMdd", Locale.KOREA).format(Date()))
            .putExtra("outTotAmt", amount.toString())
            .putExtra("outInstallment", installment)
            .putExtra("outIssuerName", "시험카드")
            .putExtra("outCardNo", "123456")
            .putExtra("outWCC", "C")
        setResult(RESULT_OK, data)
        finish()
    }

    private fun decline(cancel: Boolean) {
        val message = if (cancel) "원거래 없음 (시험)" else "한도 초과 (시험)"
        setResult(RESULT_OK, Intent().putExtra("outReplyCode", "8000").putExtra("outReplyMsg1", message).putExtra("outAuthNo", ""))
        finish()
    }
}
