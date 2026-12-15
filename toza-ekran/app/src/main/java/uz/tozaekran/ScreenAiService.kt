package uz.tozaekran

import android.accessibilityservice.AccessibilityService
import android.graphics.Bitmap
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.view.Display
import android.view.accessibility.AccessibilityEvent
import java.util.concurrent.Executors

/**
 * "Toza Ekran AI" — ixtiyoriy xizmat. Android 11+ da har ~1.5 soniyada ekran rasmini
 * telefonning o'zida AI bilan tekshiradi. 18+ topsa, asosiy xizmatga xabar beradi.
 *
 * Diqqat: bank ilovalari (Click, Payme...) bu xizmat yoqilganda "ekran translyatsiyasi"
 * deb ishlamasligi mumkin. Asosiy matn filtri bunga bog'liq emas.
 */
class ScreenAiService : AccessibilityService() {

    private val handler = Handler(Looper.getMainLooper())
    private val worker = Executors.newSingleThreadExecutor()
    private lateinit var prefs: Prefs

    @Volatile private var classifier: NsfwClassifier? = null
    @Volatile private var busy = false
    @Volatile private var hits = 0

    override fun onServiceConnected() {
        super.onServiceConnected()
        prefs = Prefs(this)
        running = true
        worker.execute { classifier = try { NsfwClassifier(this) } catch (_: Throwable) { null } }
        handler.postDelayed(loop, INTERVAL_MS)
    }

    private val loop = object : Runnable {
        override fun run() {
            try { scan() } catch (_: Throwable) { busy = false }
            handler.postDelayed(this, INTERVAL_MS)
        }
    }

    private fun scan() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) return
        if (busy || classifier == null) return
        val guard = GuardService.instance ?: return // asosiy xizmat o'chiq bo'lsa — hech narsa qilmaymiz
        val pkg = guard.scanTarget() ?: return
        val pm = getSystemService(POWER_SERVICE) as PowerManager
        if (!pm.isInteractive) return
        val soft = guard.isSoft(pkg)

        busy = true
        takeScreenshot(Display.DEFAULT_DISPLAY, worker, object : TakeScreenshotCallback {
            override fun onSuccess(result: ScreenshotResult) {
                var found: NsfwClassifier.Result? = null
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
                    busy = false
                }
                // Ketma-ket 2 marta aniqlansagina bloklaymiz (adashishni kamaytirish uchun)
                val r = found
                hits = if (r != null) hits + 1 else 0
                if (r != null && hits >= 2) {
                    hits = 0
                    val why = "AI: 18+ rasm (porn %.0f%%, hentai %.0f%%, sexy %.0f%%)".format(
                        r.porn * 100, r.hentai * 100, r.sexy * 100)
                    handler.post { GuardService.instance?.onAiDetected(why, pkg) }
                }
            }

            override fun onFailure(errorCode: Int) {
                busy = false
            }
        })
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {}
    override fun onInterrupt() {}

    override fun onDestroy() {
        running = false
        handler.removeCallbacksAndMessages(null)
        worker.execute { classifier?.close(); classifier = null }
        worker.shutdown()
        super.onDestroy()
    }

    companion object {
        @Volatile var running = false
            private set
        private const val INTERVAL_MS = 1500L
    }
}
