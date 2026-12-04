package uz.tozaekran

import android.accessibilityservice.AccessibilityService
import android.graphics.Bitmap
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.os.SystemClock
import android.view.Display
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import java.util.ArrayDeque
import java.util.concurrent.Executors

/**
 * Asosiy himoya xizmati (Maxsus imkoniyatlar / Accessibility).
 *  1) Ekrandagi matnni o'qiydi — sayt manzili, Telegram kanal nomi, qidiruv so'zi.
 *  2) Android 11+ da har ~1.5 soniyada ekran rasmini AI bilan tekshiradi.
 * 18+ topilsa — Bosh ekranga qaytaradi va qora oyna ko'rsatadi.
 */
class GuardService : AccessibilityService() {

    private val handler = Handler(Looper.getMainLooper())
    private val worker = Executors.newSingleThreadExecutor()
    private lateinit var prefs: Prefs
    private lateinit var overlay: BlockOverlay

    @Volatile private var classifier: NsfwClassifier? = null
    @Volatile private var scanBusy = false
    private var currentPkg: String? = null
    private var lastTextCheck = 0L
    private var textCheckPending = false
    private var lastBlockAt = 0L
    @Volatile private var aiHits = 0
    @Volatile private var graceUntil = 0L
    private fun inGrace() = SystemClock.uptimeMillis() < graceUntil

    override fun onServiceConnected() {
        super.onServiceConnected()
        prefs = Prefs(this)
        overlay = BlockOverlay(this)
        // Oyna yopilgach 5 soniya qayta tekshirmaymiz — aks holda bir xil narsaga qayta-qayta yopiladi
        overlay.onHidden = { graceUntil = SystemClock.uptimeMillis() + GRACE_MS }
        running = true
        worker.execute {
            classifier = try { NsfwClassifier(this) } catch (_: Throwable) { null }
        }
        handler.postDelayed(scanLoop, SCAN_INTERVAL_MS)
    }

    // ---------------- Matn tekshiruvi ----------------

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        if (event == null || !::prefs.isInitialized) return
        val pkg = event.packageName?.toString()
        if (event.eventType == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED && pkg != null) {
            currentPkg = pkg
        }
        if (pkg == packageName || overlay.isShowing || inGrace()) return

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

    // ---------------- Rasm tekshiruvi (AI) ----------------

    private val scanLoop = object : Runnable {
        override fun run() {
            try { prefs.tickStrict(); scanScreen() } finally { handler.postDelayed(this, SCAN_INTERVAL_MS) }
        }
    }

    private fun scanScreen() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) return
        if (!(prefs.imageScan || prefs.strictActive) || scanBusy || overlay.isShowing || inGrace()) return
        if (classifier == null) return
        // Hozir ochiq ilova (klaviatura emas, asosiy oyna)
        val activePkg = try { rootInActiveWindow?.packageName?.toString() } catch (_: Exception) { null } ?: currentPkg
        if (activePkg == packageName || !prefs.isWatched(activePkg)) return
        val pm = getSystemService(POWER_SERVICE) as PowerManager
        if (!pm.isInteractive) return

        scanBusy = true
        try {
            takeScreenshot(Display.DEFAULT_DISPLAY, worker, object : TakeScreenshotCallback {
                override fun onSuccess(result: ScreenshotResult) {
                    var found: NsfwClassifier.Result? = null
                    val pkgAtShot = activePkg
                    val soft = isSoftApp(pkgAtShot)
                    try {
                        val hw = Bitmap.wrapHardwareBuffer(result.hardwareBuffer, result.colorSpace)
                        result.hardwareBuffer.close()
                        val bmp = hw?.copy(Bitmap.Config.ARGB_8888, false)
                        hw?.recycle()
                        if (bmp != null) {
                            found = classifier?.check(bmp, if (soft) NsfwClassifier.SOFT else prefs.sensitivity)
                            bmp.recycle()
                        }
                    } catch (_: Throwable) {
                    } finally {
                        scanBusy = false
                    }
                    // Ketma-ket 2 marta aniqlansagina bloklaymiz (adashishni kamaytirish uchun)
                    val r = found
                    aiHits = if (r != null) aiHits + 1 else 0
                    if (r != null && aiHits >= 2) {
                        aiHits = 0
                        val why = "AI: 18+ rasm (porn %.0f%%, hentai %.0f%%, sexy %.0f%%)".format(
                            r.porn * 100, r.hentai * 100, r.sexy * 100)
                        handler.post { blockContent(why, pkgAtShot) }
                    }
                }

                override fun onFailure(errorCode: Int) {
                    scanBusy = false
                }
            })
        } catch (_: Throwable) {
            scanBusy = false
        }
    }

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
        handler.removeCallbacksAndMessages(null)
        if (::overlay.isInitialized) overlay.hide()
        worker.execute { classifier?.close(); classifier = null }
        worker.shutdown()
        super.onDestroy()
    }

    companion object {
        @Volatile var running = false
            private set

        private const val SCAN_INTERVAL_MS = 1500L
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
