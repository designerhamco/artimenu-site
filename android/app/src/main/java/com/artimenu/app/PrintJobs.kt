package com.artimenu.app

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.Executors

/** Prints one job at a time, in the order the page asked, on a background thread. */
object PrintJobs {
    private val executor = Executors.newSingleThreadExecutor()

    /** [documents] is the JSON array of receipt documents; [done] gets null on success or the reason it failed. */
    fun print(context: Context, documents: JSONArray, done: (String?) -> Unit) {
        val appContext = context.applicationContext
        executor.execute {
            val result = try {
                val config = PrinterConfig.load(appContext) ?: throw PrinterException("앱에서 프린터를 먼저 골라 주세요.")
                val bytes = mutableListOf<ByteArray>()
                for (index in 0 until documents.length()) {
                    val bitmap = ReceiptRenderer.render(documents.getJSONObject(index))
                    bytes.add(ReceiptRenderer.toEscPos(bitmap))
                    bitmap.recycle()
                }
                PrinterLinks.open(appContext, config).use { link ->
                    link.write(EscPos.INIT)
                    bytes.forEach { link.write(it) }
                }
                null
            } catch (error: PrinterException) {
                error.message
            } catch (error: Exception) {
                "프린터에 인쇄하지 못했어요."
            }
            done(result)
        }
    }

    /** The test receipt of 프린터 설정: what the connection and the roll width look like. */
    fun testDocument(paper: String, printerName: String): JSONArray = JSONArray().put(JSONObject()
        .put("paper", paper)
        .put("blocks", JSONArray()
            .put(JSONObject().put("type", "text").put("text", "아티메뉴 시험 인쇄").put("size", "l").put("bold", true).put("align", "center"))
            .put(JSONObject().put("type", "text").put("text", printerName).put("size", "s").put("align", "center"))
            .put(JSONObject().put("type", "rule"))
            .put(JSONObject().put("type", "text").put("text", "2 × 아메리카노").put("size", "l").put("bold", true))
            .put(JSONObject().put("type", "text").put("text", "- 온도: 아이스"))
            .put(JSONObject().put("type", "pair").put("left", "합계").put("right", "9,000원").put("bold", true))
            .put(JSONObject().put("type", "box").put("text", "글자가 잘리지 않고 양옆이 다 보이면 성공이에요"))
            .put(JSONObject().put("type", "text").put("text", "${if (paper == "58") "58" else "80"}mm 용지").put("size", "s"))))
}
