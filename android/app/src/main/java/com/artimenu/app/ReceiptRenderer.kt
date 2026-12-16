package com.artimenu.app

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Typeface
import org.json.JSONObject

/**
 * Draws one receipt document from the site (lib/receipt-document.ts: paper + blocks of text, pair, rule, box) into
 * a black-and-white picture as wide as the printer's dots: 80mm rolls print 576 dots, 58mm rolls 384 dots.
 */
object ReceiptRenderer {
    private const val BASE = 24f
    private const val SIDE = 16f
    private const val GAP = 6f

    fun widthFor(paper: String): Int = if (paper == "58") 384 else 576

    fun render(document: JSONObject): Bitmap {
        val width = widthFor(document.optString("paper", "80"))
        val blocks = document.optJSONArray("blocks")
        val height = layout(blocks, width, null).toInt() + 16
        val bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bitmap)
        canvas.drawColor(Color.WHITE)
        layout(blocks, width, canvas)
        return bitmap
    }

    /** Lays the blocks out top to bottom; draws them when [canvas] is given. Returns the height used. */
    private fun layout(blocks: org.json.JSONArray?, width: Int, canvas: Canvas?): Float {
        var y = 8f
        val inner = width - SIDE * 2
        if (blocks == null) return y
        for (index in 0 until blocks.length()) {
            val block = blocks.optJSONObject(index) ?: continue
            val paint = paint(block.optString("size", "m"), block.optBoolean("bold", false))
            when (block.optString("type")) {
                "text" -> {
                    val center = block.optString("align") == "center"
                    for (line in wrap(block.optString("text"), paint, inner)) {
                        val x = if (center) (width - paint.measureText(line)) / 2 else SIDE
                        y += lineHeight(paint)
                        canvas?.drawText(line, x, y - paint.descent(), paint)
                    }
                    y += GAP
                }
                "pair" -> {
                    val right = block.optString("right")
                    val rightWidth = paint.measureText(right)
                    val lines = wrap(block.optString("left"), paint, inner - rightWidth - 16f)
                    lines.forEachIndexed { lineIndex, line ->
                        y += lineHeight(paint)
                        canvas?.drawText(line, SIDE, y - paint.descent(), paint)
                        if (lineIndex == 0) canvas?.drawText(right, width - SIDE - rightWidth, y - paint.descent(), paint)
                    }
                    y += GAP
                }
                "rule" -> {
                    y += 8f
                    canvas?.drawRect(SIDE, y, width - SIDE, y + 2f, Paint().apply { color = Color.BLACK })
                    y += 2f + 12f
                }
                "box" -> {
                    val textPaint = paint("m", true)
                    val lines = wrap(block.optString("text"), textPaint, inner - 24f)
                    val top = y + 4f
                    y = top + 10f
                    for (line in lines) {
                        y += lineHeight(textPaint)
                        canvas?.drawText(line, SIDE + 12f, y - textPaint.descent(), textPaint)
                    }
                    y += 10f
                    canvas?.drawRect(SIDE, top, width - SIDE, y, Paint().apply {
                        color = Color.BLACK; style = Paint.Style.STROKE; strokeWidth = 3f
                    })
                    y += GAP + 4f
                }
            }
        }
        return y
    }

    private fun paint(size: String, bold: Boolean): Paint = Paint().apply {
        color = Color.BLACK
        isAntiAlias = true
        textSize = BASE * when (size) { "s" -> 0.85f; "l" -> 1.5f; "xl" -> 2.4f; else -> 1f }
        typeface = Typeface.create(Typeface.DEFAULT, if (bold) Typeface.BOLD else Typeface.NORMAL)
    }

    private fun lineHeight(paint: Paint): Float = paint.fontSpacing * 1.05f

    /** Greedy wrap that prefers spaces and breaks inside a word only when one word is wider than the line. */
    private fun wrap(text: String, paint: Paint, maxWidth: Float): List<String> {
        if (text.isEmpty()) return listOf("")
        val lines = mutableListOf<String>()
        for (paragraph in text.split('\n')) {
            var current = ""
            for (word in paragraph.split(' ')) {
                val candidate = if (current.isEmpty()) word else "$current $word"
                if (paint.measureText(candidate) <= maxWidth) { current = candidate; continue }
                if (current.isNotEmpty()) lines.add(current)
                current = ""
                var rest = word
                while (paint.measureText(rest) > maxWidth && rest.length > 1) {
                    val count = paint.breakText(rest, true, maxWidth, null).coerceAtLeast(1)
                    lines.add(rest.substring(0, count))
                    rest = rest.substring(count)
                }
                current = rest
            }
            lines.add(current)
        }
        return lines
    }

    /** ESC/POS bytes for one receipt: the picture, then feed and cut. Dots darker than mid-grey print. */
    fun toEscPos(bitmap: Bitmap): ByteArray {
        val width = bitmap.width
        val pixels = IntArray(width * bitmap.height)
        bitmap.getPixels(pixels, 0, width, 0, 0, width, bitmap.height)
        val raster = EscPos.raster(width, bitmap.height) { x, y ->
            val pixel = pixels[y * width + x]
            val luminance = (Color.red(pixel) * 299 + Color.green(pixel) * 587 + Color.blue(pixel) * 114) / 1000
            luminance < 128
        }
        return raster + EscPos.FEED_AND_CUT
    }
}
