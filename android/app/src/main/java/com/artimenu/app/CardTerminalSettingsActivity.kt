package com.artimenu.app

import android.app.Activity
import android.content.pm.PackageManager
import android.graphics.Typeface
import android.os.Bundle
import android.text.InputType
import android.view.ViewGroup
import android.widget.Button
import android.widget.CheckBox
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.RadioButton
import android.widget.RadioGroup
import android.widget.ScrollView
import android.widget.TextView

/** 카드 결제 연결: which payment app takes card payments (앱투앱), its terminal number and test mode. */
class CardTerminalSettingsActivity : Activity() {
    private lateinit var providerGroup: RadioGroup
    private lateinit var catIdField: EditText
    private lateinit var testMode: CheckBox
    private lateinit var current: TextView
    private lateinit var status: TextView

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val padding = dp(20)
        val column = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(padding, padding, padding, padding)
        }
        column.addView(text("카드 결제 연결", 22f).apply { setTypeface(typeface, Typeface.BOLD) })
        current = text("", 15f).also { column.addView(it) }
        column.addView(text("이 기기에 깔린 결제사(VAN) 앱으로 카드 결제를 해요. 결제사와 계약하고 받은 단말기 번호를 넣어 주세요.", 14f))

        column.addView(heading("결제 앱"))
        providerGroup = RadioGroup(this).apply {
            addView(radio(ID_NONE, "연결 안 함"))
            CardTerminals.all().forEachIndexed { index, provider ->
                val installed = isInstalled(provider.packageName)
                addView(radio(ID_PROVIDER + index, provider.name + if (installed) "" else " (이 기기에 없음)"))
            }
        }
        column.addView(providerGroup)

        column.addView(heading("단말기 번호 (CAT ID)"))
        catIdField = EditText(this).apply {
            inputType = InputType.TYPE_CLASS_TEXT
            hint = "결제사에서 받은 번호"
            minHeight = dp(48)
        }
        column.addView(catIdField)
        testMode = CheckBox(this).apply {
            text = "시험 서버로 결제 (진짜 돈이 나가지 않아요)"
            textSize = 16f
            minHeight = dp(48)
        }
        column.addView(testMode)

        column.addView(LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            setPadding(0, dp(16), 0, 0)
            addView(button("저장") { save() })
        })
        status = text("", 15f).also { column.addView(it) }
        column.addView(text("연결한 뒤에는 아티메뉴 카운터의 결제 창에서 '카드 단말기로 결제'를 누르면 결제 앱이 열려요. 승인되면 아티메뉴에 결제 완료로 기록돼요.", 13f).apply {
            setPadding(0, dp(24), 0, 0)
        })
        val scroll = ScrollView(this).apply { addView(column) }
        MainActivity.keepClearOfSystemBars(scroll)
        setContentView(scroll)

        val saved = CardTerminalConfig.load(this)
        val index = CardTerminals.all().indexOfFirst { it.key == saved?.provider?.key }
        providerGroup.check(if (index >= 0) ID_PROVIDER + index else ID_NONE)
        catIdField.setText(saved?.catId.orEmpty())
        testMode.isChecked = saved?.testMode ?: true
        showCurrent()
    }

    private fun showCurrent() {
        val saved = CardTerminalConfig.load(this)
        current.text = if (saved == null) "아직 연결한 결제 앱이 없어요." else "지금 연결: ${saved.provider.name}" + if (saved.testMode) " · 시험 서버" else ""
    }

    private fun save() {
        val checked = providerGroup.checkedRadioButtonId
        if (checked == ID_NONE) {
            CardTerminalConfig.clear(this)
            status.text = "카드 결제 연결을 껐어요."
            showCurrent()
            return
        }
        val provider = CardTerminals.all().getOrNull(checked - ID_PROVIDER) ?: return
        val catId = catIdField.text.toString().trim()
        if (provider != CardTerminals.FAKE && catId.isEmpty()) { status.text = "단말기 번호를 넣어 주세요."; return }
        if (catId.length > 20 || !catId.all { it.isLetterOrDigit() }) { status.text = "단말기 번호는 영문과 숫자로 20자까지예요."; return }
        CardTerminalConfig.save(this, CardTerminalConfig(provider, catId, testMode.isChecked))
        status.text = if (isInstalled(provider.packageName)) "저장했어요." else "저장했어요. ${provider.name}을 이 기기에 설치해야 결제할 수 있어요."
        showCurrent()
    }

    private fun isInstalled(packageName: String): Boolean = try {
        packageManager.getPackageInfo(packageName, 0)
        true
    } catch (error: PackageManager.NameNotFoundException) {
        false
    }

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
        layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
    }

    companion object {
        private const val ID_NONE = 1
        private const val ID_PROVIDER = 10
    }
}
