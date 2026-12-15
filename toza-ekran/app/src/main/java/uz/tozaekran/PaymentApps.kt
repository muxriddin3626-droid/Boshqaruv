package uz.tozaekran

import android.content.Context

/**
 * Bank va to'lov ilovalari. Toza Ekran ular ochiq paytda ekrandan hech narsa o'qimaydi
 * va tekshirmaydi (xavfsizlik va maxfiylik uchun).
 */
object PaymentApps {

    private val PACKAGES = setOf(
        "air.com.ssdsoftwaresolutions.clickuz", // Click SuperApp
        "uz.click.evo",
        "uz.dida.payme",                         // Payme
        "uz.paynet.app", "uz.paynet",
        "uz.kapitalbank.android",
        "uz.fuzzstorm.apelsin",                  // Apelsin / Uzum
        "uz.uzumbank.android", "uz.uzum.bank", "uz.uzum.market",
        "uz.anorbank.mobile", "uz.anor.bank",
        "uz.humo.mobile", "uz.uzcard.mobile",
        "uz.ipakyulibank.mobile", "uz.agrobank.mobile",
        "uz.xalqbank.mobile", "uz.nbu.mobile", "uz.asakabank.mobile",
        "uz.tbcbank.mobile", "uz.hamkorbank.mobile", "uz.davrbank.mobile",
    )

    /** Ilova nomi yoki paket nomida shu so'zlar bo'lsa — to'lov ilovasi deb hisoblaymiz. */
    private val KEYWORDS = listOf(
        "click", "payme", "paynet", "uzum", "apelsin", "anorbank", "humo", "uzcard",
        "bank", "banking", "wallet", "hamyon", "pay", "tolov", "to'lov", "платеж", "банк", "кошелек",
    )

    // Aniq so'z sifatida tekshiriladigan qisqa kalitlar (masalan "pay" -> "paypal" ham, lekin "display" emas)
    private val cache = HashMap<String, Boolean>()

    @Synchronized
    fun isPayment(context: Context, pkg: String?): Boolean {
        if (pkg == null) return false
        cache[pkg]?.let { return it }
        var res = pkg in PACKAGES
        if (!res) {
            val label = try {
                val pm = context.packageManager
                pm.getApplicationLabel(pm.getApplicationInfo(pkg, 0)).toString()
            } catch (_: Exception) { "" }
            val hay = (pkg + " " + label).lowercase()
            res = KEYWORDS.any { k ->
                if (k.length <= 4) Regex("(^|[^a-z0-9])" + Regex.escape(k) + "([^a-z0-9]|$)").containsMatchIn(hay)
                else hay.contains(k)
            }
        }
        cache[pkg] = res
        return res
    }
}
