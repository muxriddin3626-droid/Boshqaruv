package uz.tozaekran

import android.accessibilityservice.AccessibilityService
import android.content.Context
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.drawable.GradientDrawable
import android.os.Handler
import android.os.Looper
import android.text.InputType
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.view.inputmethod.InputMethodManager
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView

/** Butun ekranni yopadigan qora oyna. */
class BlockOverlay(private val service: AccessibilityService) {

    private val wm = service.getSystemService(Context.WINDOW_SERVICE) as WindowManager
    private val handler = Handler(Looper.getMainLooper())
    private var view: View? = null

    /** Oyna yopilganda chaqiriladi. */
    var onHidden: (() -> Unit)? = null

    val isShowing: Boolean get() = view != null

    /** 18+ kontent topilganda: Allohni eslatuvchi oyat, duo va istig'for. */
    fun showContentBlock(reason: String, withReminder: Boolean = true) {
        hide()
        val col = baseLayout()
        col.addView(text("🛡️", 52f, Color.WHITE))
        col.addView(text("18+ kontent bloklandi", 24f, Color.WHITE, bold = true))
        col.addView(text(reason, 12f, 0xFF6F7F7C.toInt()))

        var wait = 3
        if (withReminder) {
            wait = 10
            val ayah = Reminders.AYAHS.random()
            col.addView(section("Alloh ko'rib turibdi"))
            col.addView(arabic(ayah.arabic))
            col.addView(text("«${ayah.meaning}»", 16f, 0xFFE6EEEC.toInt()))
            col.addView(text(ayah.source, 12f, 0xFF8FA39F.toInt()))

            col.addView(section("Bu ishni qayta qilmaslik duosi"))
            col.addView(arabic(Reminders.DUA_ARABIC))
            col.addView(text(Reminders.DUA_TRANSLIT, 15f, 0xFFCFE3DE.toInt(), italic = true))
            col.addView(text(Reminders.DUA_MEANING, 15f, 0xFFE6EEEC.toInt()))
            col.addView(text(Reminders.DUA_SOURCE, 12f, 0xFF8FA39F.toInt()))

            col.addView(section("Istig'for"))
            col.addView(arabic(Reminders.ISTIGHFAR_ARABIC))
            col.addView(text(Reminders.ISTIGHFAR_TRANSLIT, 15f, 0xFFCFE3DE.toInt(), italic = true))
            col.addView(text(Reminders.ISTIGHFAR_MEANING, 15f, 0xFFE6EEEC.toInt()))
            col.addView(text(Reminders.HOPE, 14f, 0xFFB8C4C2.toInt()))
        } else {
            col.addView(text("Toza Ekran sizni himoya qildi.\nBu sahifa yopildi.", 16f, 0xFFB8C4C2.toInt()))
        }

        val okLabel = if (withReminder) "Omin" else "Tushunarli"
        val ok = button("$okLabel ($wait)")
        ok.isEnabled = false
        ok.setOnClickListener { hide() }
        col.addView(ok)

        val scroll = ScrollView(service).apply {
            setBackgroundColor(0xFA0E1513.toInt())
            isFillViewport = true
            addView(col)
        }
        col.setBackgroundColor(Color.TRANSPARENT)
        attach(scroll, focusable = false)

        var left = wait
        val tick = object : Runnable {
            override fun run() {
                if (view !== scroll) return
                left--
                if (left > 0) {
                    ok.text = "$okLabel ($left)"
                    handler.postDelayed(this, 1000)
                } else {
                    ok.text = okLabel
                    ok.isEnabled = true
                }
            }
        }
        handler.postDelayed(tick, 1000)
        if (!withReminder) handler.postDelayed({ if (view === scroll) hide() }, 8000)
    }

    private fun section(s: String) = text(s, 18f, 0xFF4FD1B0.toInt(), bold = true).apply {
        setPadding(0, dp(22), 0, dp(4))
    }

    private fun arabic(s: String) = TextView(service).apply {
        text = s
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 24f)
        setTextColor(Color.WHITE)
        gravity = Gravity.CENTER
        textDirection = View.TEXT_DIRECTION_RTL
        setLineSpacing(0f, 1.35f)
        setPadding(0, dp(6), 0, dp(6))
    }

    /** Qat'iy rejimda ilovani o'chirish/to'xtatishga urinilganda. */
    fun showStrictBlock(leftText: String) {
        hide()
        val root = baseLayout()
        root.addView(text("🔒", 56f, Color.WHITE))
        root.addView(text("Qat'iy rejim yoqilgan", 24f, Color.WHITE, bold = true))
        root.addView(text("Toza Ekranni o'chirib ham, to'xtatib ham bo'lmaydi.\nQolgan vaqt: $leftText", 16f, 0xFFB8C4C2.toInt()))
        root.addView(arabic("إِنَّ اللَّهَ مَعَ الصَّابِرِينَ"))
        root.addView(text("«Albatta, Alloh sabr qiluvchilar bilandir» (Baqara, 153)", 15f, 0xFFE6EEEC.toInt()))
        root.addView(text("Siz bu qarorni o'zingiz, kuchli paytingizda qabul qilgansiz. Unga sodiq qoling. 💪", 14f, 0xFF8FA39F.toInt()))
        val ok = button("Chiqish")
        ok.setOnClickListener { hide() }
        root.addView(ok)
        attach(root, focusable = false)
        handler.postDelayed({ if (view === root) hide() }, 7000)
    }

    /** Sozlamalarda ilovani o'chirishga urinilganda — PIN so'raladi. */
    fun showPinBlock(onCorrectPin: (String) -> Boolean, onExit: () -> Unit) {
        hide()
        val root = baseLayout()
        root.addView(text("🔒", 56f, Color.WHITE))
        root.addView(text("Himoyalangan", 24f, Color.WHITE, bold = true))
        root.addView(text("Toza Ekran sozlamalarini o'zgartirish uchun ota-ona PIN-kodini kiriting.", 15f, 0xFFB8C4C2.toInt()))

        val input = EditText(service).apply {
            inputType = InputType.TYPE_CLASS_NUMBER or InputType.TYPE_NUMBER_VARIATION_PASSWORD
            hint = "PIN"
            setTextColor(Color.WHITE)
            setHintTextColor(0xFF6F7F7C.toInt())
            gravity = Gravity.CENTER
            textSize = 22f
            background = rounded(0xFF22302E.toInt())
            setPadding(dp(16), dp(12), dp(16), dp(12))
        }
        root.addView(input, LinearLayout.LayoutParams(dp(220), LinearLayout.LayoutParams.WRAP_CONTENT).apply {
            topMargin = dp(20)
        })
        val err = text("", 14f, 0xFFFF7A70.toInt())
        root.addView(err)

        val unlock = button("Ochish")
        unlock.setOnClickListener {
            if (onCorrectPin(input.text.toString())) {
                hideKeyboard(input)
                hide()
            } else {
                err.text = "PIN noto'g'ri"
                input.setText("")
            }
        }
        root.addView(unlock)

        val exit = button("Chiqish", secondary = true)
        exit.setOnClickListener {
            hideKeyboard(input)
            hide()
            onExit()
        }
        root.addView(exit)
        attach(root, focusable = true)
        input.requestFocus()
    }

    fun hide() {
        handler.removeCallbacksAndMessages(null)
        val had = view != null
        view?.let { runCatching { wm.removeView(it) } }
        view = null
        if (had) onHidden?.invoke()
    }

    private fun attach(v: View, focusable: Boolean) {
        var flags = WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or
                WindowManager.LayoutParams.FLAG_FULLSCREEN
        if (!focusable) flags = flags or WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
        val lp = WindowManager.LayoutParams(
            WindowManager.LayoutParams.MATCH_PARENT,
            WindowManager.LayoutParams.MATCH_PARENT,
            WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
            flags,
            PixelFormat.TRANSLUCENT
        )
        lp.softInputMode = WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE
        try {
            wm.addView(v, lp)
            view = v
        } catch (_: Exception) {
            view = null
        }
    }

    private fun baseLayout() = LinearLayout(service).apply {
        orientation = LinearLayout.VERTICAL
        gravity = Gravity.CENTER
        setBackgroundColor(0xFA0E1513.toInt())
        setPadding(dp(32), dp(32), dp(32), dp(32))
        isClickable = true // ostidagi ilovaga bosish o'tmasin
    }

    private fun text(s: String, sp: Float, color: Int, bold: Boolean = false, italic: Boolean = false) = TextView(service).apply {
        text = s
        setTextSize(TypedValue.COMPLEX_UNIT_SP, sp)
        setTextColor(color)
        gravity = Gravity.CENTER
        if (bold) setTypeface(typeface, android.graphics.Typeface.BOLD)
        if (italic) setTypeface(typeface, android.graphics.Typeface.ITALIC)
        setPadding(0, dp(6), 0, dp(6))
    }

    private fun button(s: String, secondary: Boolean = false): Button {
        val b = Button(service)
        b.text = s
        b.isAllCaps = false
        b.textSize = 16f
        b.setTextColor(if (secondary) 0xFFB8C4C2.toInt() else Color.WHITE)
        b.background = rounded(if (secondary) 0x00000000 else 0xFF0E7C66.toInt())
        b.layoutParams = LinearLayout.LayoutParams(dp(220), dp(52)).apply { topMargin = dp(16) }
        return b
    }

    private fun rounded(color: Int) = GradientDrawable().apply {
        setColor(color)
        cornerRadius = dp(14).toFloat()
    }

    private fun hideKeyboard(v: View) {
        val imm = service.getSystemService(Context.INPUT_METHOD_SERVICE) as InputMethodManager
        imm.hideSoftInputFromWindow(v.windowToken, 0)
    }

    private fun dp(v: Int) = (v * service.resources.displayMetrics.density).toInt()
}
