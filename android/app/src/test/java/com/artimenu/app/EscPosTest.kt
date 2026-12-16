package com.artimenu.app

import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Test

class EscPosTest {
    @Test
    fun packsDotsLeftToRightWithTheHeader() {
        // 10 dots wide (2 bytes a row), 1 row: dots 0, 7 and 8 are black.
        val bytes = EscPos.raster(10, 1) { x, _ -> x == 0 || x == 7 || x == 8 }
        assertArrayEquals(byteArrayOf(0x1D, 0x76, 0x30, 0x00, 2, 0, 1, 0, 0x81.toByte(), 0x80.toByte()), bytes)
    }

    @Test
    fun splitsTallPicturesIntoBands() {
        val bytes = EscPos.raster(8, 500) { _, _ -> false }
        // 240 + 240 + 20 rows: three headers of 8 bytes plus one byte a row.
        assertEquals(3 * 8 + 500, bytes.size)
        assertEquals(20, bytes[bytes.size - 20 - 8 + 6].toInt())
    }
}
