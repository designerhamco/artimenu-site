package com.artimenu.app

import android.content.Context
import org.json.JSONObject

/** The receipt printer chosen on this device (프린터 설정), kept in the app's own storage. */
data class PrinterConfig(
    val connection: String,
    val name: String,
    val usbVendorId: Int = 0,
    val usbProductId: Int = 0,
    val bluetoothAddress: String = "",
    val host: String = "",
    val port: Int = 9100,
) {
    fun toInfoJson(): String = JSONObject()
        .put("configured", true)
        .put("name", name)
        .put("connection", connection)
        .toString()

    companion object {
        private const val PREFS = "printer"
        val NOT_CONFIGURED: String = JSONObject().put("configured", false).toString()

        fun load(context: Context): PrinterConfig? {
            val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            val connection = prefs.getString("connection", null) ?: return null
            if (connection !in setOf("usb", "bluetooth", "network")) return null
            return PrinterConfig(
                connection = connection,
                name = prefs.getString("name", null) ?: return null,
                usbVendorId = prefs.getInt("usbVendorId", 0),
                usbProductId = prefs.getInt("usbProductId", 0),
                bluetoothAddress = prefs.getString("bluetoothAddress", "") ?: "",
                host = prefs.getString("host", "") ?: "",
                port = prefs.getInt("port", 9100),
            )
        }

        fun save(context: Context, config: PrinterConfig) {
            context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
                .putString("connection", config.connection)
                .putString("name", config.name)
                .putInt("usbVendorId", config.usbVendorId)
                .putInt("usbProductId", config.usbProductId)
                .putString("bluetoothAddress", config.bluetoothAddress)
                .putString("host", config.host)
                .putInt("port", config.port)
                .apply()
        }

        fun clear(context: Context) {
            context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().clear().apply()
        }
    }
}
