package com.artimenu.app

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.app.PendingIntent
import android.bluetooth.BluetoothManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.graphics.Typeface
import android.hardware.usb.UsbDevice
import android.hardware.usb.UsbManager
import android.os.Build
import android.os.Bundle
import android.text.InputType
import android.view.View
import android.view.ViewGroup
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.RadioButton
import android.widget.RadioGroup
import android.widget.ScrollView
import android.widget.TextView

/**
 * 프린터 설정: pick how this device reaches its receipt printer (USB · 블루투스 · 네트워크), save it and print a test
 * receipt. The roll width of real receipts follows the site's 설정 › 인쇄; the width here is only for the test.
 */
class PrinterSettingsActivity : Activity() {
    private lateinit var connectionGroup: RadioGroup
    private lateinit var detail: LinearLayout
    private lateinit var status: TextView
    private lateinit var current: TextView
    private var paper = "80"
    private var selectedUsb: UsbDevice? = null
    private var selectedBluetooth: Pair<String, String>? = null
    private var hostField: EditText? = null
    private var portField: EditText? = null
    private var pendingUsbSave = false

    private val usbPermission = object : BroadcastReceiver() {
        override fun onReceive(context: Context, intent: Intent) {
            if (intent.action != ACTION_USB_PERMISSION) return
            val granted = intent.getBooleanExtra(UsbManager.EXTRA_PERMISSION_GRANTED, false)
            if (pendingUsbSave && granted) save() else if (pendingUsbSave) say("USB 프린터 사용을 허용해야 인쇄할 수 있어요.")
            pendingUsbSave = false
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val padding = dp(20)
        val column = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(padding, padding, padding, padding)
        }
        column.addView(text("프린터 설정", 22f).apply { setTypeface(typeface, Typeface.BOLD) })
        current = text("", 15f).also { column.addView(it) }
        column.addView(heading("연결 방식"))
        connectionGroup = RadioGroup(this).apply {
            addView(radio(ID_USB, "USB 케이블"))
            addView(radio(ID_BLUETOOTH, "블루투스"))
            addView(radio(ID_NETWORK, "네트워크 (랜 · 와이파이)"))
            setOnCheckedChangeListener { _, _ -> showDetail() }
        }
        column.addView(connectionGroup)
        detail = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        column.addView(detail)

        column.addView(heading("시험 인쇄 용지 폭"))
        column.addView(RadioGroup(this).apply {
            orientation = RadioGroup.HORIZONTAL
            addView(radio(ID_PAPER_80, "80mm"))
            addView(radio(ID_PAPER_58, "58mm"))
            check(ID_PAPER_80)
            setOnCheckedChangeListener { _, id -> paper = if (id == ID_PAPER_58) "58" else "80" }
        })

        column.addView(LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            setPadding(0, dp(16), 0, 0)
            addView(button("저장") { save() })
            addView(button("시험 인쇄") { testPrint() })
        })
        status = text("", 15f).also { column.addView(it) }
        column.addView(text("실제 영수증의 용지 폭은 아티메뉴 설정 › 인쇄에서 정해요. 앱을 켜 두는 동안 주문이 접수되면 인쇄 창 없이 바로 나와요.", 13f).apply {
            setPadding(0, dp(24), 0, 0)
        })
        val scroll = ScrollView(this).apply { addView(column) }
        MainActivity.keepClearOfSystemBars(scroll)
        setContentView(scroll)

        val filter = IntentFilter(ACTION_USB_PERMISSION)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) registerReceiver(usbPermission, filter, RECEIVER_NOT_EXPORTED)
        else registerReceiver(usbPermission, filter)

        val saved = PrinterConfig.load(this)
        connectionGroup.check(when (saved?.connection) { "bluetooth" -> ID_BLUETOOTH; "network" -> ID_NETWORK; else -> ID_USB })
        showCurrent()
    }

    override fun onDestroy() {
        unregisterReceiver(usbPermission)
        super.onDestroy()
    }

    private fun showCurrent() {
        val saved = PrinterConfig.load(this)
        current.text = if (saved == null) "아직 고른 프린터가 없어요." else "지금 프린터: ${saved.name}"
    }

    private fun showDetail() {
        detail.removeAllViews()
        selectedUsb = null
        selectedBluetooth = null
        hostField = null
        portField = null
        when (connectionGroup.checkedRadioButtonId) {
            ID_USB -> showUsb()
            ID_BLUETOOTH -> showBluetooth()
            ID_NETWORK -> showNetwork()
        }
    }

    private fun showUsb() {
        val manager = getSystemService(UsbManager::class.java)
        val devices = manager?.deviceList?.values?.filter { PrinterLinks.usbOutput(it) != null }.orEmpty()
        if (devices.isEmpty()) {
            detail.addView(text("연결된 USB 프린터가 없어요. OTG 케이블로 프린터를 연결하고 전원을 켠 뒤 '다시 찾기'를 눌러 주세요.", 14f))
        }
        val saved = PrinterConfig.load(this)
        val group = RadioGroup(this)
        devices.forEachIndexed { index, device ->
            val label = usbName(device)
            group.addView(radio(index + 100, label))
            if (saved?.usbVendorId == device.vendorId && saved.usbProductId == device.productId) { group.check(index + 100); selectedUsb = device }
        }
        group.setOnCheckedChangeListener { _, id -> selectedUsb = devices.getOrNull(id - 100) }
        detail.addView(group)
        detail.addView(button("다시 찾기") { showDetail() })
    }

    @SuppressLint("MissingPermission")
    private fun showBluetooth() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S &&
            checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT) != PackageManager.PERMISSION_GRANTED) {
            detail.addView(text("페어링한 프린터를 보려면 '근처 기기' 권한이 필요해요.", 14f))
            detail.addView(button("권한 허용") { requestPermissions(arrayOf(Manifest.permission.BLUETOOTH_CONNECT), BLUETOOTH_REQUEST) })
            return
        }
        val adapter = getSystemService(BluetoothManager::class.java)?.adapter
        if (adapter == null) { detail.addView(text("이 기기는 블루투스를 쓸 수 없어요.", 14f)); return }
        if (!adapter.isEnabled) { detail.addView(text("블루투스가 꺼져 있어요. 켜고 '다시 찾기'를 눌러 주세요.", 14f)) }
        val devices = adapter.bondedDevices.orEmpty().toList()
        if (devices.isEmpty() && adapter.isEnabled) {
            detail.addView(text("페어링한 기기가 없어요. 먼저 휴대폰 설정 › 블루투스에서 프린터를 페어링해 주세요(비밀번호는 보통 0000 또는 1234).", 14f))
        }
        val saved = PrinterConfig.load(this)
        val group = RadioGroup(this)
        devices.forEachIndexed { index, device ->
            val name = device.name ?: device.address
            group.addView(radio(index + 200, "$name (${device.address})"))
            if (saved?.bluetoothAddress == device.address) { group.check(index + 200); selectedBluetooth = name to device.address }
        }
        group.setOnCheckedChangeListener { _, id ->
            selectedBluetooth = devices.getOrNull(id - 200)?.let { (it.name ?: it.address) to it.address }
        }
        detail.addView(group)
        detail.addView(button("다시 찾기") { showDetail() })
    }

    private fun showNetwork() {
        val saved = PrinterConfig.load(this)?.takeIf { it.connection == "network" }
        detail.addView(text("프린터 IP 주소 (프린터 자가진단 인쇄에 나와요)", 14f))
        hostField = EditText(this).apply {
            hint = "예: 192.168.0.50"
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_URI
            setText(saved?.host.orEmpty())
        }.also { detail.addView(it) }
        detail.addView(text("포트", 14f))
        portField = EditText(this).apply {
            inputType = InputType.TYPE_CLASS_NUMBER
            setText((saved?.port ?: 9100).toString())
        }.also { detail.addView(it) }
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == BLUETOOTH_REQUEST) showDetail()
    }

    /** Saves the choice; a USB printer first asks the system for permission to use it. Returns false when nothing was chosen. */
    private fun save(): Boolean {
        val config = when (connectionGroup.checkedRadioButtonId) {
            ID_USB -> {
                val device = selectedUsb ?: return say("USB 프린터를 골라 주세요.")
                val manager = getSystemService(UsbManager::class.java)
                if (manager != null && !manager.hasPermission(device)) {
                    pendingUsbSave = true
                    val flags = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) PendingIntent.FLAG_MUTABLE else 0
                    manager.requestPermission(device, PendingIntent.getBroadcast(this, 0, Intent(ACTION_USB_PERMISSION).setPackage(packageName), flags))
                    say("USB 프린터 사용을 허용해 주세요.")
                    return false
                }
                PrinterConfig("usb", usbName(device), usbVendorId = device.vendorId, usbProductId = device.productId)
            }
            ID_BLUETOOTH -> {
                val (name, address) = selectedBluetooth ?: return say("블루투스 프린터를 골라 주세요.")
                PrinterConfig("bluetooth", name, bluetoothAddress = address)
            }
            else -> {
                val host = hostField?.text?.toString()?.trim().orEmpty()
                if (!Regex("^[A-Za-z0-9.-]{1,253}$").matches(host)) return say("프린터 IP 주소를 확인해 주세요.")
                val port = portField?.text?.toString()?.toIntOrNull()?.takeIf { it in 1..65535 } ?: return say("포트를 확인해 주세요.")
                PrinterConfig("network", "$host:$port", host = host, port = port)
            }
        }
        PrinterConfig.save(this, config)
        showCurrent()
        say("저장했어요. 시험 인쇄로 확인해 보세요.")
        return true
    }

    private fun testPrint() {
        if (!save()) return
        val config = PrinterConfig.load(this) ?: return
        say("인쇄하는 중이에요…")
        PrintJobs.print(this, PrintJobs.testDocument(paper, config.name)) { failure ->
            runOnUiThread { say(failure ?: "보냈어요. 영수증이 나왔는지 확인해 주세요.") }
        }
    }

    private fun usbName(device: UsbDevice): String =
        listOfNotNull(device.manufacturerName, device.productName).joinToString(" ").ifBlank { "USB 기기 ${device.vendorId}:${device.productId}" }

    private fun say(message: String): Boolean { status.text = message; return false }

    private fun dp(value: Int): Int = (value * resources.displayMetrics.density).toInt()

    private fun heading(label: String) = text(label, 16f).apply {
        setTypeface(typeface, Typeface.BOLD)
        setPadding(0, dp(20), 0, dp(4))
    }

    private fun text(value: String, size: Float) = TextView(this).apply {
        text = value
        textSize = size
        setPadding(0, dp(8), 0, dp(8))
    }

    private fun radio(id: Int, label: String) = RadioButton(this).apply {
        this.id = id
        text = label
        textSize = 16f
        minHeight = dp(48)
    }

    private fun button(label: String, onClick: () -> Unit) = Button(this).apply {
        text = label
        setOnClickListener { onClick() }
        layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f).apply { marginEnd = dp(8) }
    }

    companion object {
        private const val ACTION_USB_PERMISSION = "com.artimenu.app.USB_PERMISSION"
        private const val BLUETOOTH_REQUEST = 2
        private const val ID_USB = 1
        private const val ID_BLUETOOTH = 2
        private const val ID_NETWORK = 3
        private const val ID_PAPER_80 = 10
        private const val ID_PAPER_58 = 11
    }
}
