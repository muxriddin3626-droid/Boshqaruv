package uz.tozaekran

import android.accessibilityservice.AccessibilityService
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import java.util.ArrayDeque

/**
 * Asosiy himoya xizmati (Maxsus imkoniyatlar / Accessibility).
 *  1) Ekrandagi matnni o'qiydi — sayt manzili, Telegram kanal nomi, qidiruv so'zi.
 *  2) "Toza Ekran AI" xizmati topgan 18+ rasmlarni ham shu yerda bloklaydi.
 * 18+ topilsa — Bosh ekranga qaytaradi va qora oyna ko'rsatadi.
 */
class GuardService : AccessibilityService() {

    private val handler = Handler(Looper.getMainLooper())
    private lateinit var prefs: Prefs
    private lateinit var overlay: BlockOverlay

    private var currentPkg: String? = null
    private var lastTextCheck = 0L
    private var textCheckPending = false
    private var lastBlockAt = 0L
    @Volatile private var graceUntil = 0L
    private fun inGrace() = SystemClock.uptimeMillis() < graceUntil

    override fun onServiceConnected() {
        super.onServiceConnected()
        prefs = Prefs(this)
        overlay = BlockOverlay(this)
        // Oyna yopilgach 5 soniya qayta tekshirmaymiz — aks holda bir xil narsaga qayta-qayta yopiladi
        overlay.onHidden = { graceUntil = SystemClock.uptimeMillis() + GRACE_MS }
        running = true
        instance = this
        handler.postDelayed(tickLoop, TICK_MS)
    }

    // ---------------- Matn tekshiruvi ----------------

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        if (event == null || !::prefs.isInitialized) return
        val pkg = event.packageName?.toString()
        if (event.eventType == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED && pkg != null) {
            currentPkg = pkg
        }
        if (pkg == packageName || overlay.isShowing || inGrace()) return
        if (PaymentApps.isPayment(this, pkg)) return // to'lov ilovalarini umuman ko'rmaymiz

        // Matn yozilayotganda (qidiruv) — darhol tekshiramiz
        if (event.eventType == AccessibilityEvent.TYPE_VIEW_TEXT_CHANGED && prefs.textScan && prefs.isWatched(pkg)) {
            val typed = event.text?.joinToString(" ") ?: ""
            TextFilter.find(typed, prefs.sensitivity, prefs.customWords)?.let {
                blockContent("Qidiruv: \"$it\"", pkg)
                return
            }
        }

        val now = SystemClock.uptimeMillis()
        if (now - lastTextCheck >= TEXT_THROTTLE_MS) {
            lastTextCheck = now
            checkScreenText()
        } else if (!textCheckPending) {
            textCheckPending = true
            handler.postDelayed({
                textCheckPending = false
                lastTextCheck = SystemClock.uptimeMillis()
                checkScreenText()
            }, TEXT_THROTTLE_MS)
        }
    }

    private fun checkScreenText() {
        if (overlay.isShowing || inGrace()) return
        val root = try { rootInActiveWindow } catch (_: Exception) { null } ?: return
        val pkg = root.packageName?.toString() ?: currentPkg
        if (pkg == packageName) return
        if (PaymentApps.isPayment(this, pkg)) return // matnni o'qimaymiz ham

        val text = collectText(root)

        // O'chirishdan himoya: Sozlamalarda ilova sahifasi ochilsa PIN so'raymiz
        if (pkg != null && pkg in PROTECTED_PKGS &&
            text.contains(getString(R.string.app_name), ignoreCase = true)
        ) {
            if (prefs.strictActive) {
                performGlobalAction(GLOBAL_ACTION_HOME)
                overlay.showStrictBlock(prefs.strictLeftText())
                return
            }
            if (prefs.protect && prefs.hasPin && !prefs.isUnlocked()) {
                showPinGuard()
                return
            }
        }

        if (!prefs.isWatched(pkg)) return // siz tanlamagan ilova — tegmaymiz
        if (!prefs.textScan && !prefs.strictActive) return
        // Instagram'da oddiy post matnlariga tegmaymiz — faqat 18+ sayt manzillari va o'zingiz qo'shgan so'zlar
        val sens = if (isSoftApp(pkg)) 0 else prefs.sensitivity
        TextFilter.find(text, sens, prefs.customWords)?.let {
            blockContent("Topilgan so'z: \"$it\"", pkg)
        }
    }

    private fun collectText(root: AccessibilityNodeInfo): String {
        val sb = StringBuilder()
        val queue = ArrayDeque<AccessibilityNodeInfo>()
        queue.add(root)
        var count = 0
        while (queue.isNotEmpty() && count < MAX_NODES) {
            val n = queue.poll() ?: break
            count++
            n.text?.let { sb.append(it).append('\n') }
            n.contentDescription?.let { sb.append(it).append('\n') }
            for (i in 0 until n.childCount) {
                val c = try { n.getChild(i) } catch (_: Exception) { null }
                if (c != null) queue.add(c)
            }
        }
        return sb.toString()
    }

    // ---------------- AI xizmati bilan aloqa ----------------
    // Ekran rasmini olish alohida "Toza Ekran AI" xizmatida — bank ilovalari (Click va b.)
    // ekran rasmini oladigan xizmatni "translyatsiya" deb bloklaydi, shuning uchun uni ajratdik.

    private val tickLoop = object : Runnable {
        override fun run() {
            try { prefs.tickStrict() } finally { handler.postDelayed(this, TICK_MS) }
        }
    }

    /** AI xizmati uchun: hozir qaysi ilovani tekshirish kerak (yoki null — tekshirmaslik). */
    fun scanTarget(): String? {
        if (!::prefs.isInitialized || overlay.isShowing || inGrace()) return null
        val pkg = try { rootInActiveWindow?.packageName?.toString() } catch (_: Exception) { null } ?: currentPkg
        if (pkg == null || pkg == packageName || !prefs.isWatched(pkg)) return null
        if (PaymentApps.isPayment(this, pkg)) return null
        return pkg
    }

    fun isSoft(pkg: String?) = isSoftApp(pkg)

    fun onAiDetected(reason: String, pkg: String?) = blockContent(reason, pkg)

    // ---------------- Bloklash ----------------

    private fun blockContent(reason: String, pkg: String?) {
        val now = SystemClock.uptimeMillis()
        if (now - lastBlockAt < 1500) return
        lastBlockAt = now
        prefs.incBlocked()
        prefs.addLog("${appLabel(pkg)} — $reason")
        if (isSoftApp(currentPkg)) {
            // Instagram yopilmaydi: o'sha post/reels'dan keyingisiga o'tkazamiz
            if (!scrollPast()) performGlobalAction(GLOBAL_ACTION_BACK)
        } else {
            performGlobalAction(GLOBAL_ACTION_BACK)
            handler.postDelayed({ performGlobalAction(GLOBAL_ACTION_HOME) }, 150)
        }
        overlay.showContentBlock(reason, prefs.reminder)
    }

    private fun appLabel(pkg: String?): String {
        if (pkg == null) return "?"
        return try {
            packageManager.getApplicationLabel(packageManager.getApplicationInfo(pkg, 0)).toString()
        } catch (_: Exception) { pkg }
    }

    private fun isSoftApp(pkg: String?) = pkg != null && pkg in SOFT_PKGS

    /** Ekrandagi eng katta aylantiriladigan ro'yxatni keyingi elementga suradi. */
    private fun scrollPast(): Boolean {
        val root = try { rootInActiveWindow } catch (_: Exception) { null } ?: return false
        val queue = ArrayDeque<AccessibilityNodeInfo>()
        queue.add(root)
        var count = 0
        while (queue.isNotEmpty() && count < MAX_NODES) {
            val n = queue.poll() ?: break
            count++
            if (n.isScrollable && n.performAction(AccessibilityNodeInfo.ACTION_SCROLL_FORWARD)) return true
            for (i in 0 until n.childCount) {
                val c = try { n.getChild(i) } catch (_: Exception) { null }
                if (c != null) queue.add(c)
            }
        }
        return false
    }

    private fun showPinGuard() {
        overlay.showPinBlock(
            onCorrectPin = { pin ->
                val ok = prefs.checkPin(pin)
                if (ok) prefs.unlockedUntil = System.currentTimeMillis() + UNLOCK_MS
                ok
            },
            onExit = { performGlobalAction(GLOBAL_ACTION_HOME) }
        )
    }

    override fun onInterrupt() {}

    override fun onDestroy() {
        running = false
        if (instance === this) instance = null
        handler.removeCallbacksAndMessages(null)
        if (::overlay.isInitialized) overlay.hide()
        super.onDestroy()
    }

    companion object {
        @Volatile var running = false
            private set
        @Volatile var instance: GuardService? = null
            private set

        private const val TICK_MS = 1500L
        private const val TEXT_THROTTLE_MS = 500L
        private const val MAX_NODES = 800
        private const val GRACE_MS = 5000L
        private const val UNLOCK_MS = 10 * 60 * 1000L

        /** Bu ilovalar yopilmaydi, faqat aniq 18+ bloklanadi. */
        private val SOFT_PKGS = setOf(
            "com.instagram.android",
            "com.instagram.lite",
            "com.instagram.barcelona", // Threads
        )

        /** Ilovani o'chirish mumkin bo'lgan tizim ilovalari. */
        private val PROTECTED_PKGS = setOf(
            "com.android.settings",
            "com.android.vending",
            "com.google.android.packageinstaller",
            "com.android.packageinstaller",
            "com.miui.securitycenter",
            "com.miui.packageinstaller",
            "com.samsung.android.packageinstaller",
            "com.coloros.safecenter",
            "com.oplus.safecenter",
            "com.huawei.systemmanager",
        )
    }
}
