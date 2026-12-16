package com.artimenu.app

import java.io.ByteArrayOutputStream

/** ESC/POS commands for a receipt drawn as a picture: works on any ESC/POS printer, Korean included. */
object EscPos {
    val INIT = byteArrayOf(0x1B, 0x40)
    /** Feed a few lines past the tear bar, then a partial cut (ignored by printers without a cutter). */
    val FEED_AND_CUT = byteArrayOf(0x1B, 0x64, 0x04, 0x1D, 0x56, 0x42, 0x00)
    private const val ROWS_PER_BLOCK = 240

    /**
     * Packs a black-and-white picture into `GS v 0` raster blocks (8 dots a byte, left dot in the high bit).
     * Sent in bands of [ROWS_PER_BLOCK] rows because small printers keep only a short buffer.
     */
    fun raster(width: Int, height: Int, isBlack: (x: Int, y: Int) -> Boolean): ByteArray {
        val bytesPerRow = (width + 7) / 8
        val out = ByteArrayOutputStream()
        var top = 0
        while (top < height) {
            val rows = minOf(ROWS_PER_BLOCK, height - top)
            out.write(byteArrayOf(0x1D, 0x76, 0x30, 0x00,
                (bytesPerRow and 0xFF).toByte(), ((bytesPerRow shr 8) and 0xFF).toByte(),
                (rows and 0xFF).toByte(), ((rows shr 8) and 0xFF).toByte()))
            for (y in top until top + rows) {
                for (column in 0 until bytesPerRow) {
                    var value = 0
                    for (bit in 0 until 8) {
                        val x = column * 8 + bit
                        if (x < width && isBlack(x, y)) value = value or (0x80 ushr bit)
                    }
                    out.write(value)
                }
            }
            top += rows
        }
        return out.toByteArray()
    }
}
