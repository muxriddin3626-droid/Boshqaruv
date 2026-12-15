package uz.tozaekran

import android.app.Activity
import android.app.AlertDialog
import android.app.admin.DevicePolicyManager
import android.content.ClipData
import android.content.ClipboardManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.text.InputType
import android.view.Gravity
import android.view.View
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.RadioButton
import android.widget.RadioGroup
import android.widget.ScrollView
import android.widget.Switch
import android.widget.TextView
import android.widget.Toast

class MainActivity : Activity() {

    private lateinit var prefs: Prefs
    private var pinPassed = false
    private var askedApps = false

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        prefs = Prefs(this)
        pinPassed = savedInstanceState?.getBoolean("pin_ok") ?: false
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        outState.putBoolean("pin_ok", pinPassed)
    }

    override fun onResume() {
        super.onResume()
        val recent = System.currentTimeMillis() - lastPinOk < 5 * 60 * 1000L
        if (prefs.hasPin && !pinPassed && !recent) askPinToEnter() else render()
    }

    override fun onStop() {
        super.onStop()
        if (!isChangingConfigurations) pinPassed = false
    }

    // ---------------- PIN ----------------

    private fun askPinToEnter() {
        setContentView(View(this))
        val input = pinField()
        AlertDialog.Builder(this)
            .setTitle("Ota-ona PIN-kodi")
            .setView(wrap(input))
            .setCancelable(false)
            .setPositiveButton("Kirish") { _, _ ->
                if (prefs.checkPin(input.text.toString())) {
                    pinPassed = true
                    lastPinOk = System.currentTimeMillis()
                    // Sozlamalardagi himoyani ham 10 daqiqaga ochamiz (xizmatni sozlash uchun)
                    prefs.unlockedUntil = System.currentTimeMillis() + 10 * 60 * 1000L
                    render()
                } else {
                    toast("PIN noto'g'ri")
                    finish()
                }
            }
            .setNegativeButton("Chiqish") { _, _ -> finish() }
            .show()
    }

    private fun setPinDialog() {
        val input = pinField()
        AlertDialog.Builder(this)
            .setTitle(if (prefs.hasPin) "Yangi PIN-kod" else "PIN-kod o'rnatish")
            .setMessage("Kamida 4 ta raqam. Bu PIN bolangizga aytilmasin.")
            .setView(wrap(input))
            .setPositiveButton("Saqlash") { _, _ ->
                val pin = input.text.toString()
                if (pin.length < 4) toast("Kamida 4 ta raqam kiriting")
                else { prefs.setPin(pin); pinPassed = true; lastPinOk = System.currentTimeMillis(); toast("PIN saqlandi"); render() }
            }
            .setNegativeButton("Bekor", null)
            .apply {
                if (prefs.hasPin && !prefs.strictActive) setNeutralButton("PIN'ni o'chirish") { _, _ ->
                    prefs.setPin(null); toast("PIN o'chirildi"); render()
                }
            }
            .show()
    }

    // ---------------- Asosiy ekran ----------------

    private fun render() {
        val col = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(16), dp(16), dp(16), dp(32))
            setBackgroundColor(0xFFF3F6F5.toInt())
        }

        // Holat
        val enabled = isServiceEnabled()
        val strict = prefs.strictActive
        val dpm = getSystemService(Context.DEVICE_POLICY_SERVICE) as DevicePolicyManager
        val admin = ComponentName(this, AdminReceiver::class.java)
        val adminOn = dpm.isAdminActive(admin)
        // Qat'iy rejim (yuqorida, doim ko'rinadi)
        col.addView(card {
            addView(title("🔒 Qat'iy rejim — kunga qo'yish", Color.BLACK))
            if (strict) {
                addView(title("Yoqilgan — qolgan vaqt: ${prefs.strictLeftText()}", 0xFF0E7C66.toInt(), 16f))
                addView(body("Shu vaqt tugaguncha Toza Ekranni o'chirib, to'xtatib yoki sozlamalarini pasaytirib bo'lmaydi. PIN-kod ham ochmaydi."))
                addView(secondary("Muddatni uzaytirish") { chooseStrictDays(extend = true) })
            } else {
                addView(body("Necha kunga qo'ysangiz, shu muddat tugaguncha ilovani o'chirib ham, himoyani to'xtatib ham bo'lmaydi."))
                addView(body((if (enabled) "✅" else "❌") + " Maxsus imkoniyatlar (himoya xizmati)"))
                if (!enabled) addView(secondary("Himoya xizmatini yoqish") {
                    startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS))
                })
                addView(body((if (adminOn) "✅" else "❌") + " Qurilma administratori"))
                if (!adminOn) addView(secondary("Qurilma administratorini yoqish") { requestAdmin(admin) })
                addView(primary("Kunni tanlash va yoqish") {
                    when {
                        !enabled -> toast("Avval himoya xizmatini yoqing (❌ belgili qator)")
                        !adminOn -> { toast("Avval Qurilma administratorini yoqing"); requestAdmin(admin) }
                        else -> chooseStrictDays(extend = false)
                    }
                })
            }
        })

        col.addView(card {
            addView(title(if (enabled) "🛡️ Himoya yoqilgan" else "⚠️ Himoya o'chiq",
                if (enabled) 0xFF0E7C66.toInt() else 0xFFC0392B.toInt(), 22f))
            addView(body(
                if (enabled) "Ekrandagi 18+ matn va rasmlar bloklanadi: brauzer, Telegram, Instagram, YouTube va boshqa ilovalarda."
                else "Ishlashi uchun \"Maxsus imkoniyatlar\" bo'limida Toza Ekran xizmatini yoqing."
            ))
            addView(body("Bloklangan: ${prefs.blockedCount} marta"))
            if (!enabled) {
                addView(primary("Himoyani yoqish") {
                    startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS))
                })
                if (Build.VERSION.SDK_INT >= 33) {
                    addView(body("Agar \"Cheklangan sozlama\" deb chiqsa: Ilova haqida → ⋮ (yuqori o'ng burchak) → \"Cheklangan sozlamalarga ruxsat berish\" ni bosing, so'ng qayta urining."))
                    addView(secondary("Ilova haqida sahifasini ochish") {
                        startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName")))
                    })
                }
            }
        })

        // Qaysi ilovalar
        col.addView(card {
            addView(title("📱 Qaysi ilovalarda bloklansin?", Color.BLACK))
            if (!prefs.appsChosen) {
                addView(body("Hozir barcha ilovalar tekshirilyapti. Faqat kerakli ilovalarni tanlang — qolganlariga Toza Ekran tegmaydi."))
            } else {
                val names = prefs.watchedApps.map { labelOf(it) }.sorted()
                addView(body(if (names.isEmpty()) "Hech qanday ilova tanlanmagan — hech narsa bloklanmaydi!"
                    else "Tekshiriladi (${names.size}): " + names.joinToString(", ")))
            }
            addView(primary("Ilovalarni tanlash") { pickApps() })
        })

        // Tekshiruv turlari
        col.addView(card {
            addView(title("Nimani tekshirish", Color.BLACK))
            addView(switch("Matn va sayt manzillari", prefs.textScan, !strict) { prefs.textScan = it })
            val canImg = Build.VERSION.SDK_INT >= Build.VERSION_CODES.R
            if (!canImg) {
                addView(body("Rasmni AI bilan tekshirish Android 11 va undan yangi versiyalarda ishlaydi."))
            } else {
                val aiOn = isServiceEnabled(ScreenAiService::class.java)
                addView(body((if (aiOn) "✅" else "⬜") + " Rasm va videolar (AI) — \"Toza Ekran AI\" xizmati"))
                addView(body("⚠️ Bu xizmat yoqilganda Click, Payme kabi bank ilovalari \"ekran translyatsiyasi\" deb ishlamay qoladi. Bank ilovasi kerak bo'lsa — o'chiq qoldiring, matn filtri baribir ishlaydi."))
                addView(secondary(if (aiOn) "AI xizmatini o'chirish" else "AI xizmatini yoqish") {
                    startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS))
                    toast("\"Toza Ekran AI (rasm filtri)\" ni toping")
                })
            }
        })

        // Eslatma
        col.addView(card {
            addView(title("Allohni eslatish", Color.BLACK))
            addView(switch("Bloklanganda oyat va duo ko'rsatish", prefs.reminder) { prefs.reminder = it })
            addView(body("Qur'on oyati, ko'zni haromdan saqlash duosi va istig'for chiqadi. \"Omin\" tugmasi 10 soniyadan keyin ochiladi."))
        })

        // Sezgirlik
        col.addView(card {
            addView(title("Sezgirlik", Color.BLACK))
            val group = RadioGroup(this@MainActivity)
            val labels = listOf(
                "Past — faqat 18+ saytlar va aniq porno",
                "O'rta — tavsiya etiladi",
                "Yuqori — bolalar uchun (ba'zan ortiqcha bloklaydi)",
            )
            labels.forEachIndexed { i, s ->
                group.addView(RadioButton(this@MainActivity).apply {
                    id = 1000 + i; text = s; textSize = 15f
                })
            }
            group.check(1000 + prefs.sensitivity)
            group.setOnCheckedChangeListener { _, id ->
                val v = id - 1000
                if (strict && v < prefs.sensitivity) {
                    toast("Qat'iy rejimda sezgirlikni pasaytirib bo'lmaydi")
                    group.check(1000 + prefs.sensitivity)
                } else prefs.sensitivity = v
            }
            addView(group)
        })

        // Qo'shimcha so'zlar
        col.addView(card {
            addView(title("Qo'shimcha bloklanadigan so'zlar", Color.BLACK))
            addView(body("Vergul bilan ajrating. Masalan: kanal nomi, sayt nomi."))
            val edit = EditText(this@MainActivity).apply {
                setText(prefs.customWords)
                hint = "masalan: qizlar_18, example.com"
                minLines = 2
            }
            addView(edit)
            addView(secondary("Saqlash") {
                prefs.customWords = edit.text.toString()
                toast("Saqlandi")
            })
        })

        // Ota-ona nazorati
        col.addView(card {
            addView(title("Ota-ona nazorati", Color.BLACK))
            addView(body(if (prefs.hasPin) "PIN-kod o'rnatilgan. Ilovaga kirish uchun PIN so'raladi." else "PIN-kod o'rnating — shunda bola himoyani o'chira olmaydi."))
            addView(secondary(if (prefs.hasPin) "PIN-kodni o'zgartirish" else "PIN-kod o'rnatish") { setPinDialog() })
            addView(switch("O'chirib yuborishdan himoya", (prefs.protect && prefs.hasPin) || strict, prefs.hasPin && !strict) {
                prefs.protect = it
            })
            addView(body("Yoqilsa, Sozlamalarda Toza Ekran sahifasi ochilganda PIN so'raladi (xizmatni o'chirish yoki ilovani o'chirish uchun)."))
            if (!adminOn) {
                addView(secondary("Qurilma administratorini yoqish") { requestAdmin(admin) })
            } else {
                addView(body("✅ Qurilma administratori yoqilgan — ilovani oddiy usulda o'chirib bo'lmaydi."))
            }
        })

        // Jurnal
        col.addView(card {
            addView(title("Oxirgi bloklashlar", Color.BLACK))
            val log = prefs.log
            if (log.isEmpty()) addView(body("Hali hech narsa bloklanmagan."))
            else {
                addView(body("Keragidan ortiq bloklayotgan bo'lsa, shu ro'yxatning screenshotini yuboring — sababi shu yerda yozilgan."))
                log.forEach { line ->
                    addView(TextView(this@MainActivity).apply {
                        text = line; textSize = 13f; setTextColor(0xFF2B3533.toInt())
                        setTextIsSelectable(true); setPadding(0, dp(6), 0, dp(6))
                    })
                }
                addView(secondary("Jurnalni tozalash") { prefs.clearLog(); render() })
            }
        })

        // Xavfsiz DNS
        col.addView(card {
            addView(title("Qo'shimcha: xavfsiz DNS", Color.BLACK))
            addView(body("18+ saytlarni internet darajasida ham yopish uchun: Sozlamalar → Tarmoq va internet → Shaxsiy DNS → \"Shaxsiy DNS provayderi\" ga quyidagini yozing:"))
            addView(TextView(this@MainActivity).apply {
                text = DNS_HOST; textSize = 17f; setTypeface(Typeface.MONOSPACE, Typeface.BOLD)
                setTextIsSelectable(true); setPadding(0, dp(8), 0, dp(8))
            })
            addView(secondary("Nusxalash va Sozlamalarni ochish") {
                val cm = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                cm.setPrimaryClip(ClipData.newPlainText("DNS", DNS_HOST))
                toast("Nusxalandi")
                runCatching { startActivity(Intent(Settings.ACTION_WIRELESS_SETTINGS)) }
            })
        })

        setContentView(ScrollView(this).apply { addView(col) })
        if (!prefs.appsChosen && !askedApps && isServiceEnabled()) {
            askedApps = true
            pickApps()
        }
    }

    private fun labelOf(pkg: String): String = try {
        packageManager.getApplicationLabel(packageManager.getApplicationInfo(pkg, 0)).toString()
    } catch (_: Exception) { pkg }

    /** Telefondagi ilovalar ro'yxati: belgilanganlari ustidan bloklanadi. */
    private fun pickApps() {
        val launcher = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
        val apps = packageManager.queryIntentActivities(launcher, 0)
            .map { it.activityInfo.packageName }
            .distinct()
            .filter { it != packageName }
            .map { it to labelOf(it) }

        val current: Set<String> = if (prefs.appsChosen) prefs.watchedApps
            else apps.map { it.first }.filter { it in SUGGESTED }.toSet()
        // Belgilanganlar tepada, keyin alifbo bo'yicha
        val sorted = apps.sortedWith(compareBy<Pair<String, String>>({ it.first !in current }, { it.second.lowercase() }))
        val labels = sorted.map { it.second }.toTypedArray()
        val checked = BooleanArray(sorted.size) { sorted[it].first in current }
        val strict = prefs.strictActive
        val locked = if (strict) prefs.watchedApps else emptySet()

        val dialog = AlertDialog.Builder(this)
            .setTitle("Qaysi ilovalarda 18+ bloklansin?")
            .setMultiChoiceItems(labels, checked) { d, which, isChecked ->
                if (!isChecked && sorted[which].first in locked) {
                    // Qat'iy rejimda ro'yxatdan olib tashlab bo'lmaydi
                    checked[which] = true
                    (d as AlertDialog).listView.setItemChecked(which, true)
                    toast("Qat'iy rejimda ilovani ro'yxatdan olib bo'lmaydi")
                } else checked[which] = isChecked
            }
            .setPositiveButton("Saqlash") { _, _ ->
                prefs.watchedApps = sorted.indices.filter { checked[it] }.map { sorted[it].first }.toSet() + locked
                toast("Saqlandi: ${prefs.watchedApps.size} ta ilova")
                render()
            }
            .setNegativeButton("Bekor", null)
            .create()
        dialog.show()
    }

    private fun requestAdmin(admin: ComponentName) {
        startActivity(Intent(DevicePolicyManager.ACTION_ADD_DEVICE_ADMIN)
            .putExtra(DevicePolicyManager.EXTRA_DEVICE_ADMIN, admin)
            .putExtra(DevicePolicyManager.EXTRA_ADD_EXPLANATION, getString(R.string.admin_desc)))
    }

    private fun chooseStrictDays(extend: Boolean) {
        val days = intArrayOf(1, 3, 7, 30, 90)
        val labels = days.map { "$it kun" }.toTypedArray()
        AlertDialog.Builder(this)
            .setTitle(if (extend) "Necha kunga uzaytiramiz?" else "Necha kunga?")
            .setItems(labels) { _, i -> confirmStrict(days[i]) }
            .setNegativeButton("Bekor", null)
            .show()
    }

    private fun confirmStrict(days: Int) {
        AlertDialog.Builder(this)
            .setTitle("Ishonchingiz komilmi?")
            .setMessage("$days kun davomida Toza Ekranni O'CHIRIB BO'LMAYDI va himoyani to'xtatib bo'lmaydi. Buni bekor qilish yo'li yo'q.\n\nBismillah deb boshlaysizmi?")
            .setPositiveButton("Ha, yoqaman") { _, _ ->
                prefs.startStrict(days)
                toast("Qat'iy rejim yoqildi. Alloh mustahkam qilsin!")
                render()
            }
            .setNegativeButton("Yo'q", null)
            .show()
    }

    private fun isServiceEnabled(cls: Class<*> = GuardService::class.java): Boolean {
        if (cls == GuardService::class.java && GuardService.running) return true
        if (cls == ScreenAiService::class.java && ScreenAiService.running) return true
        val list = Settings.Secure.getString(contentResolver, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES) ?: return false
        val me = ComponentName(this, cls)
        return list.split(':').any { ComponentName.unflattenFromString(it) == me }
    }

    // ---------------- UI yordamchilar ----------------

    private fun card(block: LinearLayout.() -> Unit) = LinearLayout(this).apply {
        orientation = LinearLayout.VERTICAL
        setPadding(dp(16), dp(14), dp(16), dp(14))
        background = GradientDrawable().apply { setColor(Color.WHITE); cornerRadius = dp(16).toFloat() }
        layoutParams = LinearLayout.LayoutParams(-1, -2).apply { bottomMargin = dp(12) }
        block()
    }

    private fun title(s: String, color: Int, size: Float = 18f) = TextView(this).apply {
        text = s; textSize = size; setTextColor(color); setTypeface(typeface, Typeface.BOLD)
        setPadding(0, 0, 0, dp(6))
    }

    private fun body(s: String) = TextView(this).apply {
        text = s; textSize = 14f; setTextColor(0xFF4A5553.toInt()); setPadding(0, dp(4), 0, dp(4))
    }

    private fun primary(s: String, onClick: () -> Unit) = Button(this).apply {
        text = s; isAllCaps = false; textSize = 16f; setTextColor(Color.WHITE)
        background = GradientDrawable().apply { setColor(0xFF0E7C66.toInt()); cornerRadius = dp(12).toFloat() }
        layoutParams = LinearLayout.LayoutParams(-1, dp(50)).apply { topMargin = dp(10) }
        setOnClickListener { onClick() }
    }

    private fun secondary(s: String, onClick: () -> Unit) = Button(this).apply {
        text = s; isAllCaps = false; textSize = 15f; setTextColor(0xFF0E7C66.toInt())
        background = GradientDrawable().apply {
            setColor(0xFFE4F2EE.toInt()); cornerRadius = dp(12).toFloat()
        }
        layoutParams = LinearLayout.LayoutParams(-1, dp(46)).apply { topMargin = dp(8) }
        setOnClickListener { onClick() }
    }

    private fun switch(s: String, checked: Boolean, enabled: Boolean = true, onChange: (Boolean) -> Unit) =
        Switch(this).apply {
            text = s; textSize = 15f; isChecked = checked; isEnabled = enabled
            setPadding(0, dp(8), 0, dp(8))
            setOnCheckedChangeListener { _, v -> onChange(v) }
        }

    private fun pinField() = EditText(this).apply {
        inputType = InputType.TYPE_CLASS_NUMBER or InputType.TYPE_NUMBER_VARIATION_PASSWORD
        gravity = Gravity.CENTER
        textSize = 22f
        hint = "••••"
    }

    private fun wrap(v: View) = LinearLayout(this).apply {
        setPadding(dp(24), dp(8), dp(24), 0)
        addView(v, LinearLayout.LayoutParams(-1, -2))
    }

    private fun toast(s: String) = Toast.makeText(this, s, Toast.LENGTH_SHORT).show()
    private fun dp(v: Int) = (v * resources.displayMetrics.density).toInt()

    companion object {
        const val DNS_HOST = "family.cloudflare-dns.com"

        /** Birinchi marta oldindan belgilanadigan ilovalar (telefonda bo'lsa). */
        private val SUGGESTED = setOf(
            "org.telegram.messenger", "org.telegram.messenger.web", "org.telegram.plus",
            "org.thunderdog.challegram", "com.instagram.android", "com.instagram.lite",
            "com.zhiliaoapp.musically", "com.ss.android.ugc.trill", "com.google.android.youtube",
            "com.twitter.android", "com.facebook.katana", "com.facebook.lite", "com.snapchat.android",
            "com.vkontakte.android", "com.reddit.frontpage", "com.pinterest",
            "com.android.chrome", "org.mozilla.firefox", "com.opera.browser", "com.opera.mini.native",
            "com.yandex.browser", "ru.yandex.searchplugin", "com.UCMobile.intl",
            "com.sec.android.app.sbrowser", "com.mi.globalbrowser", "com.microsoft.emmx",
            "com.brave.browser", "com.duckduckgo.mobile.android", "com.android.browser",
        )
        private var lastPinOk = 0L
    }
}
