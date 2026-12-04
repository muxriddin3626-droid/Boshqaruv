package uz.tozaekran

import android.content.Context
import android.content.SharedPreferences
import java.security.MessageDigest

/** Barcha sozlamalar bir joyda. */
class Prefs(context: Context) {
    private val sp: SharedPreferences =
        context.applicationContext.getSharedPreferences("toza_ekran", Context.MODE_PRIVATE)

    /** 0 = past, 1 = o'rta, 2 = yuqori */
    var sensitivity: Int
        get() = sp.getInt("sensitivity", 1)
        set(v) = sp.edit().putInt("sensitivity", v).apply()

    var imageScan: Boolean
        get() = sp.getBoolean("image_scan", true)
        set(v) = sp.edit().putBoolean("image_scan", v).apply()

    var textScan: Boolean
        get() = sp.getBoolean("text_scan", true)
        set(v) = sp.edit().putBoolean("text_scan", v).apply()

    /** Bloklanganda oyat, duo va istig'for ko'rsatish. */
    var reminder: Boolean
        get() = sp.getBoolean("reminder", true)
        set(v) = sp.edit().putBoolean("reminder", v).apply()

    /** Sozlamalarda ilovani o'chirishga urinishni bloklash (PIN kerak). */
    var protect: Boolean
        get() = sp.getBoolean("protect", false)
        set(v) = sp.edit().putBoolean("protect", v).apply()

    var customWords: String
        get() = sp.getString("custom_words", "") ?: ""
        set(v) = sp.edit().putString("custom_words", v).apply()

    val blockedCount: Int get() = sp.getInt("blocked_count", 0)
    fun incBlocked() = sp.edit().putInt("blocked_count", blockedCount + 1).apply()

    /** PIN to'g'ri kiritilgandan keyin vaqtincha himoya to'xtatiladi. */
    var unlockedUntil: Long
        get() = sp.getLong("unlocked_until", 0L)
        set(v) = sp.edit().putLong("unlocked_until", v).apply()

    fun isUnlocked(): Boolean = System.currentTimeMillis() < unlockedUntil

    // ---------- Qat'iy rejim ----------
    // Vaqt telefon soatidan emas, yoqilgandan beri o'tgan vaqtdan (elapsedRealtime) hisoblanadi,
    // shuning uchun soatni oldinga surib muddatni tugatib bo'lmaydi.

    val strictRemainingMs: Long get() = sp.getLong("strict_remaining", 0L)
    val strictActive: Boolean get() = strictRemainingMs > 0

    fun startStrict(days: Int) {
        val add = days * 24L * 60 * 60 * 1000
        sp.edit()
            .putLong("strict_remaining", strictRemainingMs + add)
            .putLong("strict_last_elapsed", android.os.SystemClock.elapsedRealtime())
            .putBoolean("text_scan", true)
            .putBoolean("image_scan", true)
            .apply()
    }

    /** Xizmat har necha soniyada chaqiradi: o'tgan vaqtni qolgan muddatdan ayiradi. */
    fun tickStrict() {
        val left = strictRemainingMs
        if (left <= 0) return
        val now = android.os.SystemClock.elapsedRealtime()
        val last = sp.getLong("strict_last_elapsed", now)
        val delta = if (now >= last) now - last else 0L // qayta yoqilgan bo'lsa — hisoblamaymiz
        sp.edit()
            .putLong("strict_remaining", (left - delta).coerceAtLeast(0L))
            .putLong("strict_last_elapsed", now)
            .apply()
    }

    fun strictLeftText(): String {
        val m = strictRemainingMs / 60000
        val d = m / (60 * 24)
        val h = (m / 60) % 24
        val min = m % 60
        return when {
            d > 0 -> "$d kun $h soat"
            h > 0 -> "$h soat $min daqiqa"
            else -> "$min daqiqa"
        }
    }

    // ---------- Bloklash jurnali (oxirgi 15 ta) ----------
    val log: List<String>
        get() = (sp.getString("block_log", "") ?: "").split('\n').filter { it.isNotBlank() }

    fun addLog(line: String) {
        val stamp = java.text.SimpleDateFormat("dd.MM HH:mm", java.util.Locale.US).format(java.util.Date())
        val list = listOf("$stamp  $line") + log
        sp.edit().putString("block_log", list.take(15).joinToString("\n")).apply()
    }

    fun clearLog() = sp.edit().remove("block_log").apply()

    // ---------- Tekshiriladigan ilovalar ----------
    /** Foydalanuvchi ro'yxatni hech tanlamagan bo'lsa — barcha ilovalar tekshiriladi. */
    val appsChosen: Boolean get() = sp.getBoolean("apps_chosen", false)

    var watchedApps: Set<String>
        get() = HashSet(sp.getStringSet("watched_apps", emptySet()) ?: emptySet())
        set(v) = sp.edit().putStringSet("watched_apps", HashSet(v)).putBoolean("apps_chosen", true).apply()

    fun isWatched(pkg: String?): Boolean {
        if (pkg == null) return false
        if (!appsChosen) return true
        return pkg in watchedApps
    }

    val hasPin: Boolean get() = sp.getString("pin_hash", null) != null

    fun setPin(pin: String?) {
        if (pin.isNullOrEmpty()) {
            sp.edit().remove("pin_hash").putBoolean("protect", false).apply()
        } else {
            sp.edit().putString("pin_hash", hash(pin)).apply()
        }
    }

    fun checkPin(pin: String): Boolean {
        val saved = sp.getString("pin_hash", null) ?: return true
        return saved == hash(pin)
    }

    private fun hash(pin: String): String {
        val md = MessageDigest.getInstance("SHA-256")
        val bytes = md.digest(("toza-ekran:" + pin).toByteArray())
        return bytes.joinToString("") { "%02x".format(it) }
    }
}
