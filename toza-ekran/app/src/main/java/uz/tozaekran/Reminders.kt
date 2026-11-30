package uz.tozaekran

/** Bloklanganda ko'rsatiladigan oyatlar va duolar. */
object Reminders {

    data class Ayah(val arabic: String, val meaning: String, val source: String)

    val AYAHS = listOf(
        Ayah(
            "أَلَمْ يَعْلَم بِأَنَّ اللَّهَ يَرَىٰ",
            "U Alloh (hamma narsani) ko'rib turishini bilmadimi?!",
            "Alaq surasi, 14-oyat"
        ),
        Ayah(
            "قُل لِّلْمُؤْمِنِينَ يَغُضُّوا مِنْ أَبْصَارِهِمْ وَيَحْفَظُوا فُرُوجَهُمْ ۚ ذَٰلِكَ أَزْكَىٰ لَهُمْ",
            "Mo'minlarga ayting: ko'zlarini (harom narsalardan) tiysinlar va avratlarini saqlasinlar. Bu ular uchun eng pokdir.",
            "Nur surasi, 30-oyat"
        ),
        Ayah(
            "وَلَا تَقْرَبُوا الزِّنَىٰ ۖ إِنَّهُ كَانَ فَاحِشَةً وَسَاءَ سَبِيلًا",
            "Zinoga yaqinlashmanglar! Albatta, u fahsh ish va yomon yo'ldir.",
            "Isro surasi, 32-oyat"
        ),
        Ayah(
            "إِنَّ السَّمْعَ وَالْبَصَرَ وَالْفُؤَادَ كُلُّ أُولَٰئِكَ كَانَ عَنْهُ مَسْئُولًا",
            "Albatta, quloq, ko'z va qalb — bularning barchasi (qilgan ishidan) so'raluvchidir.",
            "Isro surasi, 36-oyat"
        ),
        Ayah(
            "يَعْلَمُ خَائِنَةَ الْأَعْيُنِ وَمَا تُخْفِي الصُّدُورُ",
            "(Alloh) ko'zlarning xiyonatini ham, ko'ngillar yashirgan narsani ham biladi.",
            "G'ofir surasi, 19-oyat"
        ),
        Ayah(
            "قُلْ يَا عِبَادِيَ الَّذِينَ أَسْرَفُوا عَلَىٰ أَنفُسِهِمْ لَا تَقْنَطُوا مِن رَّحْمَةِ اللَّهِ ۚ إِنَّ اللَّهَ يَغْفِرُ الذُّنُوبَ جَمِيعًا",
            "Ayting: «Ey o'zlariga zulm qilgan bandalarim! Allohning rahmatidan noumid bo'lmanglar. Albatta, Alloh barcha gunohlarni mag'firat qiladi».",
            "Zumar surasi, 53-oyat"
        ),
    )

    // Ko'z, quloq, til, qalb va shahvat yomonligidan panoh so'rash duosi
    const val DUA_ARABIC =
        "اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ شَرِّ سَمْعِي، وَمِنْ شَرِّ بَصَرِي، وَمِنْ شَرِّ لِسَانِي، وَمِنْ شَرِّ قَلْبِي، وَمِنْ شَرِّ مَنِيِّي"
    const val DUA_TRANSLIT =
        "Allohumma inniy a'uzu bika min sharri sam'iy, va min sharri basariy, va min sharri lisaniy, va min sharri qalbiy, va min sharri maniyyiy."
    const val DUA_MEANING =
        "Allohim! Qulog'imning yomonligidan, ko'zimning yomonligidan, tilimning yomonligidan, qalbimning yomonligidan va shahvatimning yomonligidan Sening panohingga qochaman."
    const val DUA_SOURCE = "Abu Dovud, Termiziy rivoyati"

    const val ISTIGHFAR_ARABIC = "أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ وَأَتُوبُ إِلَيْهِ"
    const val ISTIGHFAR_TRANSLIT = "Astag'firullohal 'aziym va atubu ilayh."
    const val ISTIGHFAR_MEANING = "Ulug' Allohdan mag'firat so'rayman va Unga tavba qilaman."
    const val HOPE = "Tavba eshigi ochiq. Yiqilgan zahoti turgan — g'olibdir. 🤲"
}
