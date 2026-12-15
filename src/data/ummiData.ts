import { LearningMaterial } from '../types';

export const UMMI_JILIDS = [
  'Jilid 1',
  'Jilid 2',
  'Jilid 3',
  'Al-Qur\'an',
  'Gharib',
  'Tajwid',
  'Munaqosyah',
  'Tahfizh'
];

export interface UmmiTopicDetail {
  pageRange: string;
  topicTitle: string;
  arabicExample: string;
  rules: string;
  competency: string;
  teachingTips: string;
}

export interface UmmiSyllabusItem {
  jilid: string;
  title: string;
  totalPages: number;
  description: string;
  keyTopics: string[];
  modules: UmmiTopicDetail[];
}

/**
 * Kurikulum Resmi SMP (Ummi Dewasa) mengacu pada Panduan Dasar Bahasa Penanaman Konsep
 * Metodologi Ummi Foundation:
 * - Ummi Dewasa Jilid 1 = Gabungan Jilid 1 Anak + Jilid 2 Anak
 * - Ummi Dewasa Jilid 2 = Gabungan Jilid 3 Anak + Jilid 4 Anak
 * - Ummi Dewasa Jilid 3 = Gabungan Jilid 5 Anak + Jilid 6 Anak
 * - Al-Qur'an, Gharib (Hal 1-23), Tajwid Dasar (Hal 1-19), Munaqosyah & Tahfizh
 */
export const UMMI_SYLLABUS: UmmiSyllabusItem[] = [
  {
    jilid: 'Jilid 1',
    title: 'Buku Ummi Dewasa Jilid 1 (Setara Jilid 1 & 2 Anak): Huruf Hijaiyyah, Harakat A-I-U, Tanwin, Nama Harakat, & Angka Arab',
    totalPages: 40,
    description:
      'Penyesuaian SMP menggunakan buku Ummi Dewasa Jilid 1 yang merangkum Jilid 1 Anak dan Jilid 2 Anak: pengenalan huruf tunggal & sambung berharakat Fathah-Kasrah-Dhammah (A-I-U), tanda sama dengan (=), harakat Tanwin (Ban-Bin-Bun, Tan-Tin-Tun pada Ta/Ta Marbuthah), nama 6 harakat dasar, serta angka Arab.',
    keyTopics: [
      'Jilid 1 Anak (Hal 1-20/40): A-Ba s/d Ya & Nama Huruf Hijaiyyah',
      'Jilid 2 Anak (Hal 1-13): Harakat A-I-U & Tanda Sama Dengan (=)',
      'Jilid 2 Anak (Hal 14-18): Tanwin (Ban-Bin-Bun & Tan-Tin-Tun Ta Marbuthah)',
      'Jilid 2 Anak (Hal 20-21): Nama Harakat Fathah s/d Dhommatain & Angka Arab ١-٩'
    ],
    modules: [
      {
        pageRange: 'Hal 1 - 10 (Jilid 1 Anak)',
        topicTitle: 'Pengenalan Huruf Hijaiyyah Tunggal & Sambung Berharakat Fathah (A-Ba s/d Ya)',
        arabicExample: 'ا - ب  |  ا ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل م ن و هـ ء ي',
        rules:
          'Bahasa Konsep: "Ini dibaca: A, Ini dibaca: BA" (Hal 1 / Peraga 1). "Ini huruf Alif, ini huruf Ba\', dst." (Hal 20 & 40 / Peraga 20). Dibaca langsung bunyi pendek 1 ketukan tegas tanpa mengeja.',
        competency:
          'Santri mampu melafalkan 28 huruf hijaiyyah tunggal dan sambung berharakat fathah secara spontan tanpa mengeja serta mengenal nama huruf hijaiyyah.',
        teachingTips:
          'Gunakan penanaman konsep langsung pada peraga: tunjuk huruf tanpa menerangkan teori panjang, pastikan ketukan 1 harakat konsisten.'
      },
      {
        pageRange: 'Hal 11 - 22 (Jilid 2 Anak Hal 1-13)',
        topicTitle: 'Harakat Kasrah (I), Dhammah (U), & Tanda Sama Dengan (=)',
        arabicExample: 'اَ اِ اُ  |  بَ بِ بُ = بُبِبَ  |  جَ جِ جُ = جُجِجَ  |  يَ يِ يُ = يُيِيَ',
        rules:
          'Bahasa Konsep: "Ini dibaca: A, Ini dibaca: I, Ini dibaca: U" (Hal 1/1). "Jika ada tanda sama dengan, membacanya sama" (Hal 3/6, Hal 5/10, Hal 13/19). Kasrah "I" murni bukan "E", Dhommah "U" murni bukan "O".',
        competency:
          'Santri menguasai perpindahan vokal A-I-U dengan tathbiq harakat yang tepat dan memahami persamaan bentuk huruf bersambung yang ditandai (=).',
        teachingTips:
          'Drill cepat baris berharakat A-I-U dan tekankan bahasa konsep tanda (=) agar santri tidak ragu membaca kata bersambung.'
      },
      {
        pageRange: 'Hal 23 - 32 (Jilid 2 Anak Hal 14-18)',
        topicTitle: 'Harakat Tanwin (Fathatain, Kasratain, Dhammatain) & Ta Marbuthah Tanwin',
        arabicExample: 'بًا - بٍ  |  بٌ  |  تًا تٍ تٌ = ةً ةٍ ةٌ',
        rules:
          'Bahasa Konsep: "Ini dibaca: Ban, Ini dibaca: Bin" (Hal 14/21). "Ini dibaca: Bun" (Hal 16/25). "Jika ada tanda sama dengan, membacanya sama: tan-tin-tun = tan-tin-tun" (Hal 18/32).',
        competency:
          'Santri mampu melafalkan bunyi tanwin (-An, -In, -Un) secara cepat 1 ketukan termasuk saat menggunakan huruf Ta Marbuthah (ةً ةٍ ةٌ).',
        teachingTips:
          'Pastikan ujung tanwin tidak dipanjangkan menjadi mad atau terseret dengung saat dibaca per kata.'
      },
      {
        pageRange: 'Hal 33 - 40 (Jilid 2 Anak Hal 20-21)',
        topicTitle: 'Pengenalan 6 Nama Harakat Dasar, Angka Arab ١-٩, & Munaqasyah Jilid 1 Dewasa',
        arabicExample: 'َ  ِ  ُ  ً  ٍ  ٌ  |  ١  ٢  ٣  ٤  ٥  ٦  ٧  ٨  ٩',
        rules:
          'Bahasa Konsep: "Ini harokat Fathah, ini harokat Kasroh, ini harokat Dhommah, ini harokat Fathatain, ini harokat Kasrotain, ini harokat Dhommatain" (Hal 20/37). "Ini angka satu, ini angka dua, dst." (Hal 21/40).',
        competency:
          'Lulus Munaqasyah Ummi Dewasa Jilid 1 (menguasai seluruh huruf hijaiyyah, harakat A-I-U, tanwin, nama harakat, dan angka Arab dengan nilai minimal 75).',
        teachingTips:
          'Uji pengenalan nama-nama harakat dan pembacaan angka Arab secara acak sebelum menaikkan santri ke Ummi Dewasa Jilid 2.'
      }
    ]
  },
  {
    jilid: 'Jilid 2',
    title: 'Buku Ummi Dewasa Jilid 2 (Setara Jilid 3 & 4 Anak): Mad 1 & 2 Ayunan, Huruf Sukun Ditekan, & Huruf Bertasydid',
    totalPages: 40,
    description:
      'Penyesuaian SMP menggunakan buku Ummi Dewasa Jilid 2 yang merangkum Jilid 3 Anak dan Jilid 4 Anak: bacaan panjang 1 ayunan (Fathah+Alif, Fathah panjang, Kasroh+Ya\' sukun, Kasroh panjang, Dhommah+Wawu sukun, Dlommah panjang, Wawu sukun ada alifnya), coret panjang 2 ayunan, seluruh huruf sukun ditekan membacanya, serta huruf bertasydid ditekan.',
    keyTopics: [
      'Jilid 3 Anak (Hal 1-16): Mad 1 Ayunan (Alif, Ya\' Sukun, Wawu Sukun, Baris Panjang)',
      'Jilid 3 Anak (Hal 18): Coret Panjang Dibaca Panjang 2 Ayunan',
      'Jilid 4 Anak (Hal 1-14): Huruf Sukun Ditekan Membacanya (Lam, Tsa, Sin, Syin, Mim, Wawu, Ya, Ro, Ain, Ha, Kho, Hha, Ghoin, Ta, Fa, Kaf)',
      'Jilid 4 Anak (Hal 16-18): Setiap Huruf Bertasydid (dan Alif Lam Syamsiyah) Ditekan Membacanya'
    ],
    modules: [
      {
        pageRange: 'Hal 1 - 10 (Jilid 3 Anak Hal 1-9)',
        topicTitle: 'Mad 1 Ayunan: Fathah+Alif, Fathah Panjang, Kasrah+Ya\' Sukun, & Kasrah Panjang',
        arabicExample: 'بَنَ - بَانَ # تَنَ - تَانَ  |  يَتٰمَى = يَتَامَى  |  بِنَ - بِيْنَ # تِنَ - تِيْنَ  |  هِ = هٖ = هِيْ',
        rules:
          'Bahasa Konsep: "Fathah diikuti Alif dibaca panjang 1 ayunan: Bana-baana # Tana-Taana" (Hal 1/1). "Fathah panjang, dibaca panjang 1 ayunan: yataama = yataama" (Hal 4/11). "Kasroh diikuti Ya\' sukun, dibaca panjang 1 ayunan: Bina-biina # Tina-tiina" (Hal 6/14). "Kasroh panjang, dibaca panjang 1 ayunan: Hii = Hii = Hii" (Hal 9/21).',
        competency:
          'Santri konsisten membedakan ketukan pendek vs panjang tepat 1 ayunan pada mad fathah dan kasrah.',
        teachingTips:
          'Latih dengan ayunan suara lembut 1 ayunan (tidak tersentak), pastikan mizan bacaan pendek tetap 1 ketukan.'
      },
      {
        pageRange: 'Hal 11 - 20 (Jilid 3 Anak Hal 11-18)',
        topicTitle: 'Mad Dhammah+Wawu Sukun 1 Ayunan & Coret Panjang 2 Ayunan',
        arabicExample: 'بُنَ - بُوْنَ # تُنَ - تُوْنَ  |  هُ = هٗ = هُوْ  |  قَالُوْ = قَالُوْا  |  لِقَآءَنَا # إِلٰى أَجَلٍ',
        rules:
          'Bahasa Konsep: "Dhommah diikuti Wawu sukun, dibaca panjang 1 ayunan: Buna-Buuna # Tuna-Tuuna" (Hal 11/24). "Dlommah panjang, dibaca panjang 1 ayunan: Huu = Huu = Huu" (Hal 14/28). "Dlommah diikuti wawu sukun ada alifnya dibaca panjang 1 ayunan: Qooluu = Qooluu" (Hal 16/31). "Coret panjang dibaca panjang 2 ayunan: Liqooo-anaa # Ilaaa Ajalin" (Hal 18/35).',
        competency:
          'Santri menguasai perbedaan panjang 1 ayunan dan coret panjang 2 ayunan secara stabil.',
        teachingTips:
          'Pada lafadz قَالُوْا tekankan bahwa alif di akhir wawu tidak dibaca panjang tambahan, tetap 1 ayunan.'
      },
      {
        pageRange: 'Hal 21 - 30 (Jilid 4 Anak Hal 1-7)',
        topicTitle: 'Huruf Sukun Ditekan Membacanya (Lam, Tsa\', Sin, Syin, Mim, Wawu Sukun, Ya\' Sukun)',
        arabicExample: 'هَـ - هَلْ # تِ - تِلْ  |  مَا الْ = مَلْ # فِي الْ = فِلْ  |  مِ - مِثْ # تَ - تَسْ # تُ - تُشْ  |  أَ - أَمْ # مَ - مَمْ # سَ - سَمْ  |  أُ - أُوْ - أُوْنَ # أَ - أَوْ - أَوْنَ  |  إِ - إِيْ - إِيْنَ # أَ - أَيْ - أَيْنَ',
        rules:
          'Bahasa Konsep: "Lam sukun ditekan membacanya: Ha-Hal # Ti-Til" (Hal 1/1). "Lam sukun yang sebelumnya ada alif, ditekan membacanya: Mal = Mal # Fil = Fil" (Hal 2/3). "Tsa\'/Sin/Syin sukun ditekan membacanya: mi-mits, ta-tas, tu-tusy" (Hal 3/5). "Mim sukun ditekan membacanya: a-am # ma-mam # sa-sam" (Hal 4/7). "Fathah diikuti wawu sukun ditekan membacanya: u-uu-uuna # a-au-auna" (Hal 5/10). "Fathah diikuti Ya\' sukun ditekan membacanya: i-ii-iina # a-ai-aina" (Hal 7/14).',
        competency:
          'Santri membaca huruf sukun dengan penekanan bersih tanpa pantulan tambahan (tawallud) dan tidak terputus.',
        teachingTips:
          'Hindari istilah rumit; cukup gunakan bahasa penanaman konsep "ditekan membacanya" sambil memberi teladan langsung.'
      },
      {
        pageRange: 'Hal 31 - 40 (Jilid 4 Anak Hal 8-18)',
        topicTitle: 'Sukun Ro\', \'Ain, Ha/Kho/Hha, Ghoin, Ta/Fa/Kaf, Tasydid Ditekan, & Munaqasyah Jilid 2 Dewasa',
        arabicExample: 'مَ - مَرْ # مِ - مِرْ # مُ - مُرْ  |  مَ - مَعْ # مُ - مُعْ  |  يَ - يَهْ # يُ - يُخْ # يَ - يَحْ  |  يَ - يَغْ  |  يَ - يَتْ # يَ - يَفْ # يَ - يَكْ  |  أَلَا = أَلَّا # بَلْ لَا = بَلَّا  |  وَالشَّمْسِ',
        rules:
          'Bahasa Konsep: "Ro\' sukun ditekan: ma-mar # mi-mir # mu-mur" (Hal 8/17). "\'Ain sukun ditekan: ma-ma\' # mu-mu\'" (Hal 10/21). "Ha\'/Kho\'/Hha\' sukun ditekan: ya-yah, yu-yukh, ya-yahh" (Hal 12/24). "Ghoin sukun ditekan: ya-yagh, yu-yugh, ma-magh" (Hal 13/27). "Ta\'/Fa\'/Kaf sukun ditekan: ya-yat, ya-yaf, ya-yak" (Hal 14/29). "Setiap huruf bertasydid ditekan membacanya" (Hal 16/32) dan "yang sebelumnya ada alif lam, ditekan membacanya" (Hal 18/36).',
        competency:
          'Lulus Munaqasyah Ummi Dewasa Jilid 2 (menguasai mad 1 & 2 ayunan, seluruh huruf sukun non-qalqalah, dan bacaan tasydid ditekan).',
        teachingTips:
          'Pastikan suara sukun \'Ain, Ha\', dan Kho\' bersih sesuai makhraj sebelum ujian kenaikan Jilid 3 Dewasa.'
      }
    ]
  },
  {
    jilid: 'Jilid 3',
    title: 'Buku Ummi Dewasa Jilid 3 (Setara Jilid 5 & 6 Anak): Waqaf, Dengung & Tidak Dengung, Lafadz Allah, Muqotho\'ah, Qolqolah, & Tanda Waqaf',
    totalPages: 40,
    description:
      'Penyesuaian SMP menggunakan buku Ummi Dewasa Jilid 3 yang merangkum Jilid 5 Anak dan Jilid 6 Anak: kaidah waqaf lengkap, bacaan dengung lama (Nun/Mim tasydid, Idghom Bighunnah, Idghom Mitsli, Iqlab), Wawu pendek, Lafadz Allah Tarqiq/Tafkhim, Huruf Muqotho\'ah, Qolqolah (termasuk bertasydid waqof), bacaan tidak dengung (Bilaghunnah & Idh-har), Coret Panjang+Tasydid 3 ayunan, Nun Kecil, Anaa pendek, serta Tanda Waqaf & Washol.',
    keyTopics: [
      'Jilid 5 Anak (Hal 1-5): Kaidah Waqaf (Fathatain, Selain Fathatain 2 Ayunan/Pendek, Ta\' Marbuthah)',
      'Jilid 5 Anak (Hal 7-20): Bacaan Dengung Lama, Wawu Tanpa Sukun, Lafadz Allah, & Muqotho\'ah',
      'Jilid 6 Anak (Hal 1-11): Qolqolah (ق ط ب ج د & Bertasydid Waqof) serta Bacaan Tidak Dengung',
      'Jilid 6 Anak (Hal 12-20): Coret Panjang+Tasydid 3 Ayunan, Nun Kecil, Anaa Pendek, & Tanda Waqaf/Washol'
    ],
    modules: [
      {
        pageRange: 'Hal 1 - 10 (Jilid 5 Anak Hal 1-5)',
        topicTitle: 'Kaidah Waqaf Lengkap (Fathatain, Selain Fathatain Panjang 2 Ayunan/Pendek, Ta\' Marbuthah)',
        arabicExample: 'عَلِيْمًا ⬅ عَلِيْمَا  |  فَتَرْضَى ⬅ فَتَرْضَى  |  عَلِيْمٌ ⬅ عَلِيْمْ  |  خَوْفٌ ⬅ خَوْفْ  |  رُسُلٌ ⬅ رُسُلْ  |  خُسْرٍ ⬅ خُسْرْ  |  رَاضِيَةً ⬅ رَاضِيَهْ',
        rules:
          'Bahasa Konsep: Harokat fathatain waqof dibaca panjang 1 ayunan (\'Aliimaa); fathah panjang waqof tetap 1 ayunan (Fatardloo). Harokat selain fathatain jika waqof dibaca sukun: jika sebelum akhir panjang / ada fathah atau dhommah diikuti ya\'/wawu sukun dibaca 2 ayunan (\'Aliiim, khouuuf); jika pendek dibaca pendek (rusul, khusr). Ta\' marbuthoh waqof menjadi suara Ha\' sukun (roodliyah).',
        competency:
          'Santri menguasai seluruh 5 pola waqaf akhir ayat sesuai bahasa konsep Ummi.',
        teachingTips:
          'Beri perhatian ekstra pada perbedaan panjang 2 ayunan (\'Aliiim / khouuuf) vs bacaan pendek (rusul / khusr) saat waqaf.'
      },
      {
        pageRange: 'Hal 11 - 20 (Jilid 5 Anak Hal 7-20)',
        topicTitle: 'Bacaan Dengung Lama, Wawu Tidak Ada Sukun, Lafadz Allah, & Huruf Muqotho\'ah',
        arabicExample: 'إِنَّ - مِنَّا # ثُمَّ - مِمَّا  |  نْ/ًٌٍ ⬅ ي ن م و  |  مْ ⬅ م  |  نْ/ًٌٍ ⬅ ب (مِنْ بَعْدِ)  |  أُولٰئِكَ  |  بِاللّٰهِ - وَاللّٰهُ  |  ح ي ط هـ ر  |  ن ق ص ع س ل ك',
        rules:
          'Bahasa Konsep: Nun/Mim tasydid, Nun sukun/tanwin bertemu (ي ن م و), Mim sukun bertemu Mim, dan Nun sukun/tanwin bertemu Ba\' dibaca dengung yang lama. Dlommah diikuti wawu tidak ada sukun dibaca pendek (أُولٰئِكَ). Lafadz Allah didahului kasroh dibaca tarqiq (tipis), didahului fathah/dlommah dibaca tafkhim (tebal). Fathah panjang muqotho\'ah (ح ي ط هـ ر) 1 ayunan; coret panjang muqotho\'ah (ن ق ص ع س ل ك) 3 ayunan.',
        competency:
          'Santri mampu menahan dengung yang lama secara stabil, membedakan tarqiq/tafkhim Lafadz Allah, dan menguasai panjang huruf muqotho\'ah.',
        teachingTips:
          'Gunakan singkatan huruf Muqotho\'ah "Hayyu Thohura" (1 ayunan) dan "Naqosho \'Asalukum" (3 ayunan).'
      },
      {
        pageRange: 'Hal 21 - 30 (Jilid 6 Anak Hal 1-11)',
        topicTitle: 'Qolqolah (ق ط ب ج د & Tasydid Waqof) serta Bacaan Tidak Dengung',
        arabicExample: 'قْ طْ (يَقْطَعُوْنَ) - بْ (يَبْسُطُ) - جْ دْ (يَجْعَلُوْنَ - يَدْخُلُوْنَ)  |  وَتَبَّ - وَالْحَجِّ - بِالْحَقِّ  |  نْ/ًٌٍ ⬅ ل ر  |  نْ/ًٌٍ ⬅ ء هـ ح خ ع غ',
        rules:
          'Bahasa Konsep: Qof, Tho\', Ba\', Jim, Dal sukun dipantulkan membacanya (Hal 1-3). Ba\', Jim, Qof bertasydid yang dibaca waqof ditekan dan dipantulkan membacanya: Wa tabb\', Wal hajj\', Bil haqq\' (Hal 4/8). Nun sukun atau tanwin bertemu Lam/Ro\' serta huruf halqi (Hamzah, Ha\', Hha\', Kho\', \'Ain, Ghoin) dibaca tidak dengung (Hal 5-11).',
        competency:
          'Santri membedakan pantulan qolqolah biasa vs bertasydid saat waqof serta membaca tidak dengung secara tegas.',
        teachingTips:
          'Pada waqof bertasydid (وَتَبَّ - وَالْحَجِّ - بِالْحَقِّ), latih santri menahan tekanan sejenak sebelum memantulkan huruf.'
      },
      {
        pageRange: 'Hal 31 - 40 (Jilid 6 Anak Hal 12-20)',
        topicTitle: 'Coret Panjang+Tasydid 3 Ayunan, Nun Kecil, Anaa Pendek, Tanda Waqaf/Washol & Munaqasyah Jilid 3 Dewasa',
        arabicExample: 'الْحَآقَّةُ  |  نِ الَّذِيْ  |  مَثَلًا ۨ الْقَوْمُ  |  أَنَا۠ - أَنَا  |  مـ  |  ط قلى قف ج  |  صلى ق لا ز ص  |  ۛ ۛ',
        rules:
          'Bahasa Konsep: Coret panjang bertemu tasydid dibaca panjang 3 ayunan (الْحَآقَّةُ, Hal 12/28). Nun kecil di awal ayat tidak dibaca (Hal 13/29), di tengah ayat dibaca kasroh (Hal 13/30). Anaa tulisannya panjang dibaca pendek (Hal 14/31). Hal 20/40: Mim Kecil (مـ) = Waqof Lazim harus berhenti; To\', Qof Lam, Qof Fa\', Jim = tanda waqof sebaiknya berhenti; Shod Lam, Qof, Lam Alif, Zai, Shod = tanda washol sebaiknya dibaca terus; Titik tiga (ۛ ۛ) = Mu\'anaqoh berhenti di salah satu titik tiga.',
        competency:
          'Lulus Munaqasyah Akbar Khatam Ummi Dewasa Jilid 1–3 dan siap naik ke Tilawah Al-Qur\'an, Gharib, & Tajwid Dasar.',
        teachingTips:
          'Uji langsung pengenalan seluruh tanda waqaf/washol pada halaman 40 sebelum santri masuk mushaf Al-Qur\'an.'
      }
    ]
  },
  {
    jilid: 'Al-Qur\'an',
    title: 'Tilawah Mushaf Al-Qur\'an 30 Juz & Fashahah Tartil Ummi Dewasa',
    totalPages: 604,
    description:
      'Penerapan seluruh kaidah bahasa konsep Ummi Dewasa Jilid 1–3 pada mushaf Al-Qur\'an 30 Juz secara tartil, bertempo, serta menjaga waqaf dan ibtida\'.',
    keyTopics: [
      'Tilawah Mushaf Standar Utsmani 30 Juz',
      'Penerapan Kaidah Panjang 1, 2, & 3 Ayunan secara Tartil',
      'Ketetapan Dengung vs Tidak Dengung & Pantulan Qolqolah',
      'Penguasaan Tanda Waqaf, Washol, & Waqaf Mu\'anaqoh',
      'Persiapan Sertifikasi & Munaqosyah Khotmil Qur\'an'
    ],
    modules: [
      {
        pageRange: 'Juz 1 - 30',
        topicTitle: 'Tilawah Al-Qur\'an 30 Juz dengan Kaidah Tartil Ummi',
        arabicExample: 'الٓمٓ ۝ ذٰلِكَ الْكِتٰبُ لَا رَيْبَ ۛ فِيْهِ ۛ هُدًى لِّلْمُتَّقِيْنَ',
        rules:
          'Membaca mushaf standar rasm Utsmani dengan tempo tartil stabil, menerapkan seluruh kaidah waqaf, dengung, mad, dan makhraj huruf dari Jilid 1–3 Dewasa.',
        competency:
          'Mampu tilawah mandiri minimal 1–2 juz per pekan dengan kualitas tartil & fashahah mumtaz.',
        teachingTips:
          'Gunakan sistem tadarus talaqqi guru-murid dan simak berpasangan harian.'
      }
    ]
  },
  {
    jilid: 'Gharib',
    title: 'Panduan Dasar Komentar Ghorib dan Musykilat (Hal 1 - 23)',
    totalPages: 23,
    description:
      'Kumpulan lengkap komentar Gharib Metode Ummi dari Halaman 1 sampai Halaman 23: bacaan Ana, Afain/Naba-i/Mala-ihim/Mi-ah, Wa yang diikuti Alif, Laakinnaa, Adh-dhunuuna/Ar-Rosuula/As-sabiila, Tsamuuda/Salaasilaa, Qowaariiroo, Shod dibaca Sin/Shod, Baroo-ah, Imalah, Isymam, Saktah, Dlo\'fin, Tas-hil, Iituunii, dan Bi\'sal-ismu.',
    keyTopics: [
      'Hal 1 - 6: Anaa, Anaaba, Afa-in, Min Naba-i, Mala-ihim/hii, Mi-atun, & Wa+Alif (Litatluwa)',
      'Hal 9 - 13: Laakinnaa, Adh-dhunuuna, Ar-Rosuula, As-sabiila, Tsamuuda, Salaasila, & Qowaariiro',
      'Hal 15 - 19: Yabshuthu/Bashthoh, Mushoithiruun, Bimushoithir, Baroo-ah, Imalah, Isymam, & Saktah (4 Tempat)',
      'Hal 21 - 23: Dlo\'fin/Dlu\'fin, Tas-hil (A-a\'jamiyyun), Fissamaawaati\'tuunii, & Bi\'salismu'
    ],
    modules: [
      {
        pageRange: 'Hal 1 - 6',
        topicTitle: 'Ghorib Hal 1 - 6: Tulisan Ana, Fa/Ba/La/Mi Pendek, & Pengecualian Wa Diikuti Alif',
        arabicExample: 'أَنَا - أَنَا۠  |  أَنَابَ  |  أَفَإِيْن  |  مِنْ نَبَإِيْ  |  مَلَائِهِمْ - مَلَائِهِ  |  مِائَةٌ - مِائَتَيْنِ  |  لِتَتْلُوا۟',
        rules:
          'Hal 1: Semua tulisan Ana, Na-nya dibaca pendek; jika terpaksa waqof tetap dibaca panjang 1 Alif. Hal 2: Kecuali Anaaba, Anaabuu, Anaasiiyya, Al Anaamila. Hal 4: أَفَإِيْن (Fa pendek), مِنْ نَبَإِيْ (Ba pendek). Hal 5: Mala-ihim & Mala-ihii (La pendek). Hal 6: Mi-atain/Mi-ah (Mi pendek); Semua tulisan Wa diikuti alif dibaca panjang KECUALI: Litatluwa, liyabluwa, liyarbuwa, wanabluwa, lan-nad\'uwa.',
        competency:
          'Santri hafal komentar ghorib Hal 1–6 beserta pengecualian 4 kata Ana dan 5 kata Wa diikuti alif.',
        teachingTips:
          'Uji santri membaca lafadz-lafadz jebakan panjang palsu (seperti Litatluwa dan Mala-ihim) tanpa ragu.'
      },
      {
        pageRange: 'Hal 9 - 13',
        topicTitle: 'Ghorib Hal 9 - 13: Laakinnaa, Alif Shifr Mustathil (Ahzab/Insan), Tsamuuda, & Qowaariiro',
        arabicExample: 'لٰكِنَّا۠ - وَلٰكِنَّا  |  الظُّنُوْنَا۠ هُنَالِكَ  |  الرَّسُوْلَا۠ وَقَالُوْا  |  السَّبِيْلَا۠ رَبَّنَا  |  ثَمُوْدَا۠  |  سَلَاسِلَا۠  |  قَوَارِيْرَا۠',
        rules:
          'Hal 9: لٰكِنَّا۠ Na dibaca pendek; وَلٰكِنَّا Na tetap dibaca panjang. Hal 10-11: الظُّنُوْنَا۠, الرَّسُوْلَا۠, السَّبِيْلَا۠ (waqof dibaca panjang, washol dibaca pendek). Hal 12: ثَمُوْدَا۠ (Da pendek, jika terpaksa waqof dibaca sukun: Tsamuud); سَلَاسِلَا۠ (washol La pendek, jika terpaksa waqof boleh sukun/panjang 1 alif: Salaasil/salaasilaa). Hal 13: Qowaariiroo ayat 15 (waqof Ro panjang); awal ayat 16 Qowaariiro mim fiddhoh (Ro pendek); washol keduanya pendek; waqof di Qowaariiro kedua Ro dibaca sukun (qowaariir).',
        competency:
          'Santri menguasai cara membaca waqof dan washol pada QS. Al-Ahzab (10, 66, 67) serta QS. Al-Insan (4, 15, 16).',
        teachingTips:
          'Latih transisi washol maupun waqof secara bergantian terutama pada dua Qowaariiro di Surat Al-Insan ayat 15-16.'
      },
      {
        pageRange: 'Hal 15 - 19',
        topicTitle: 'Ghorib Hal 15 - 19: Shod/Sin, Awal Baroo-ah, Imalah, Isymam, & Saktah (4 Tempat)',
        arabicExample: 'يَبْصُطُ - بَصْطَةً  |  أَمْ هُمُ الْمُصَيْطِرُوْنَ  |  بِمُصَيْطِرٍ  |  بَرَآءَةٌ  |  مَجْر۪ىهَا  |  لَا تَأْمَنَّا  |  عِوَجًا ۜ قَيِّمًا',
        rules:
          'Hal 15: يَبْصُطُ & بَصْطَةً tulisannya Shod harus dibaca Sin. Hal 16: الْمُصَيْطِرُوْنَ boleh dibaca Shod atau Sin; بِمُصَيْطِرٍ tetap dibaca Shod. Hal 17: Awal surat Baroo-ah / At-Taubah tidak boleh membaca basmalah. Hal 18: مَجْر۪ىهَا Imalah (memiringkan fathah pada kasroh, Huud:41 juz 12); لَا تَأْمَنَّا Isymam (bibir mecucu/moncong di tengah dengung isyarat dlommah, Yusuf:11 juz 12). Hal 19: Saktah berhenti sejenak sekedar 1 alif tanpa bernafas di 4 tempat: Al-Kahfi:1-2 (\'iwajaa qoyyimaa), Yasin:52 (mim marqodinaa haadzaa), Al-Qiyamah:27 (waqiila man rooq), Al-Muthoffifin:14 (kallaa bal roona).',
        competency:
          'Santri hafal komentar & letak ayat-ayat ghorib populer (Imalah, Isymam, 4 tempat Saktah, Baroo-ah, dan Shod/Sin).',
        teachingTips:
          'Lakukan talaqqi musyafahah langsung agar gerakan bibir Isymam, bunyi miring Imalah, dan jeda Saktah tepat.'
      },
      {
        pageRange: 'Hal 21 - 23',
        topicTitle: 'Ghorib Hal 21 - 23: Dlo\'fin/Dlu\'fin, Tas-hil, Washol Fissamaawaat-Iituunii, & Bi\'sal-ismu',
        arabicExample: 'ضَعْفٍ - ضَعْفًا  |  ءَا۬عْجَمِيٌّ  |  فِي السَّمٰوٰتِ ائْتُوْنِيْ  |  بِئْسَ الِاسْمُ',
        rules:
          'Hal 21: ضَعْفٍ - ضَعْفًا (Dlo\'fin - dlo\'fan boleh dibaca dlu\'fin - dlu\'fan); ءَا۬عْجَمِيٌّ bacaan Tas-hil artinya meringankan bunyi hamzah yang kedua (Surat Fush-shilat ayat 44 juz 24). Hal 22: فِي السَّمٰوٰتِ ائْتُوْنِيْ (Fissamaawaat - iituunii, jika dibaca washol: fissamaawaati\'tuunii). Hal 23: بِئْسَ الِاسْمُ dibaca bi\'salismu.',
        competency:
          'Santri menuntaskan seluruh 23 halaman Panduan Dasar Komentar Ghorib dan siap ujian Munaqosyah Ghorib.',
        teachingTips:
          'Uji kemampuan menjelaskan komentar ghorib secara lisan tanpa melihat catatan saat munaqosyah internal.'
      }
    ]
  },
  {
    jilid: 'Tajwid',
    title: 'Panduan Dasar Komentar Tajwid Dasar (Hal 1 - 19)',
    totalPages: 19,
    description:
      'Kumpulan lengkap komentar Tajwid Dasar Metode Ummi dari Halaman 1 sampai Halaman 19: Hukum Nun Sukun/Tanwin, Ghunnah, Hukum Mim Sukun, Idghom Mutamatsilain/Mutajanisain/Mutaqooribain, Lafadz Allah, Qolqolah, Idz-har Wajib, Hukum Ro\', Hukum Lam Ta\'rif, dan seluruh jenis Hukum Mad hingga Mad Farq.',
    keyTopics: [
      'Hal 1 - 5: Hukum Nun Sukun/Tanwin (5 Hukum), Ghunnah, & Hukum Mim Sukun (3 Hukum)',
      'Hal 6 - 8: Mutamatsilain, Mutajanisain, Mutaqooribain, Lafadz Allah, Qolqolah, & Idz-har Wajib',
      'Hal 9 - 11: Hukum Ro\' (Tafkhim & Tarqiq) serta Hukum Lam Ta\'rif (Qomariyah & Syamsiyah)',
      'Hal 12 - 19: Lengkap 13 Hukum Mad (Thobi\'i, Wajib, Jaiz, \'Aridl, \'Iwadl, Shilah, Badal, Tamkin, Lin, Lazim, & Mad Farq)'
    ],
    modules: [
      {
        pageRange: 'Hal 1 - 5',
        topicTitle: 'Tajwid Hal 1 - 5: Hukum Nun Sukun/Tanwin (5 Hukum), Ghunnah, & Hukum Mim Sukun',
        arabicExample: 'مَنْ اٰمَنَ  |  مَنْ يَّقُوْلُ  |  مِنْ رَّبِّهِمْ  |  مِنْ بَعْدِهِ  |  جَنّٰتٍ تَجْرِيْ  |  اِنَّ - عَمَّ  |  وَأَنْتُمْ تَعْلَمُوْنَ  |  وَمِنْهُمْ مَنْ يَّقُوْلُ',
        rules:
          'Hal 1: Hukum Nun Sukun/Tanwin dibagi 5 (Idh-har Halqi, Idghom Bighunnah, Idghom Bilaghunnah, Iqlab, Ikhfa\' Haqiqi). Idh-har Halqi: bertemu Hamzah, Ha\', Kho\', \'Ain, Ghoin, Hha\'. Hal 2: Idghom Bighunnah (Ya\', Nun, Mim, Wawu); Bilaghunnah (Lam, Ro\'). Hal 3: Iqlab (Ba\'); Ikhfa\' Haqiqi (15 huruf: Ta\', Tsa\', Jim, Dal, Dzal, Zai, Sin, Syin, Shod, Dlod, Tho\', Dzo\', Fa\', Qof, Kaf). Hal 5: Ghunnah (Nun & Mim bertasydid); Hukum Mim Sukun dibagi 3: Idz-har Syafawi (selain Mim & Ba\') dan Idghom Mitsli (bertemu Mim).',
        competency:
          'Santri hafal definisi, pembagian huruf, dan contoh komentar Tajwid Hal 1–5 sesuai standar Ummi Foundation.',
        teachingTips:
          'Pastikan santri mampu melafalkan komentar tajwid secara runtut (Pengertian + Huruf + Contohnya).'
      },
      {
        pageRange: 'Hal 6 - 8',
        topicTitle: 'Tajwid Hal 6 - 8: Ikhfa\' Syafawi, Idghom (3 Jenis), Lafadz Allah, Qolqolah, & Idz-har Wajib',
        arabicExample: 'يَعْتَصِمْ بِاللّٰهِ  |  اِضْرِبْ بِّعَصَاكَ  |  اٰمَنَتْ طَّآئِفَةٌ  |  قُلْ رَّبِّ  |  شَهِدَ اللّٰهُ - بِسْمِ اللّٰهِ  |  اَلدُّنْيَا - بُنْيَانٌ - صِنْوَانٌ - قِنْوَانٌ',
        rules:
          'Hal 6: Ikhfa\' Syafawi (Mim sukun bertemu Ba\'); Idghom Mutamatsilain (huruf sama yang pertama sukun); Idghom Mutajanisain (Ta\'+Tho\', Tho\'+Ta\', Ta\'+Dal, Dal+Ta\', Tsa\'+Dzal, Dzal+Dzo\', Ba\'+Mim). Hal 7: Idghom Mutaqooribain (Qof sukun+Kaf, Lam sukun+Ro\'); Hukum Lafadz Allah dibagi 2: Tafkhim (fathah/dhommah) & Tarqiq (kasroh). Hal 8: Huruf Qolqolah ada 5 (Qof, Tho\', Ba\', Jim, Dal), dibagi 2: Sughro (mati asli) & Kubro (waqof); Idz-har Wajib (Nun sukun bertemu Ya\'/Wawu dalam 1 kalimat, di Al-Qur\'an ada 4: Addunyaa, Bunyaanun, Shinwaanun, Qinwaanun).',
        competency:
          'Santri menguasai pasangan huruf Idghom Mutajanisain/Mutaqooribain serta 4 tempat Idz-har Wajib di Al-Qur\'an.',
        teachingTips:
          'Lakukan tanya jawab berantai menyebutkan 4 tempat Idz-har Wajib dan 7 pasangan Idghom Mutajanisain.'
      },
      {
        pageRange: 'Hal 9 - 11',
        topicTitle: 'Tajwid Hal 9 - 11: Hukum Ro\' (Tafkhim & Tarqiq) serta Hukum Lam Ta\'rif',
        arabicExample: 'رَبَّنَا - بَصِيْرًا - رُزِقْنَا  |  رِزْقًا - فِرْعَوْنَ  |  اَلْبَصِيْرُ - اَلْغَفُوْرُ  |  وَالشَّمْسِ - اَلسَّلَامُ',
        rules:
          'Hal 9: Hukum Ro\' dibagi 2: Tafkhim & Tarqiq. Ro\' Tafkhim: Ro\' fathah/fathah tanwin, dlommah/dlommah tanwin, sukun didahului fathah/dlommah, sukun didahului hamzah washol, sukun didahului kasroh bertemu huruf isti\'la\' (7 huruf: Kho\', Shod, Dlod, Tho\', Dzo\', Ghoin, Qof), Ro\' hidup didahului huruf mati selain ya\' sebelumnya fathah/dhommah dibaca waqof. Hal 10: Ro\' Tarqiq: Ro\' kasroh/kasroh tanwin, sukun didahului kasroh, hidup didahului ya\' sukun dibaca waqof, hidup didahului huruf mati selain ya\' sebelumnya kasroh dibaca waqof. Hal 11: Lam Ta\'rif dibagi 2: Idz-har Qomariyah (14 huruf) & Idghom Syamsiyah (14 huruf).',
        competency:
          'Santri menguraikan syarat lengkap Ro\' Tafkhim vs Tarqiq serta membedakan 14 huruf Qomariyah & 14 huruf Syamsiyah.',
        teachingTips:
          'Ingatkan 7 huruf Isti\'la\' (Kho\', Shod, Dlod, Tho\', Dzo\', Ghoin, Qof) yang mempengaruhi Ro\' sukun setelah kasroh.'
      },
      {
        pageRange: 'Hal 12 - 19',
        topicTitle: 'Tajwid Hal 12 - 19: Seluruh Hukum Mad (Thobi\'i, Wajib, Jaiz, \'Aridl, \'Iwadl, Shilah, Badal, Tamkin, Lin, Lazim, & Farq)',
        arabicExample: 'قُوْلُوْا  |  إِذَا جَآءَكَ  |  بِمَآ أُنْزِلَ  |  حِسَابٍ ⬅ حِسَابْ  |  مُبِيْنًا ⬅ مُبِيْنَا  |  إِنَّهُۥ كَانَ  |  ضَهْرِهٖٓ إِنَّ  |  اٰمَنُوْا  |  اَلنَّبِيّٖنَ  |  مِنْ خَوْفٍ  |  وَلَا الضَّآلِّيْنَ  |  آلْاٰنَ  |  الٓمٓ  |  قُلْ آللّٰهُ',
        rules:
          'Hal 12: Huruf Mad (Alif, Wawu, Ya\'); Mad Thobi\'i (1 Alif / 2 harokat); Mad Wajib Muttashil (bertemu hamzah 1 kalimat, 2 alif / 4 harokat). Hal 13: Mad Jaiz Munfashil (bertemu hamzah bentuk alif di lain kalimat, 2 alif / 4 harokat). Hal 14: Mad \'Aridl Lissukun (mad bertemu huruf hidup dibaca waqof, 1/2/3 alif). Hal 15: Mad \'Iwadl (fathah tanwin waqof selain Ta\' marbuthoh, 1 alif / 2 harokat); Mad Shilah Qoshiroh (selain hamzah, 1 alif / 2 harokat). Hal 16: Mad Shilah Thowilah (bertemu hamzah alif, 2 alif / 4 harokat); Mad Badal (Aa, Ii, Uu panjang 1 alif / 2 harokat). Hal 17: Mad Tamkin (Ya\' kasroh bertasydid bertemu Ya\' sukun, 1 alif / 2 harokat); Mad Lin (1/2/3 Alif); Mad Lazim Mutsaqqol Kalimi (3 alif / 6 harokat); Mad Lazim Mukhoffaf Kalimi (آلْاٰنَ, 3 alif / 6 harokat). Hal 18: Mad Lazim Mutsaqqol Harfi & Mukhoffaf Harfi (3 alif / 6 harokat). Hal 19: Mad Farq (Mad Badal bertemu tasydid, 3 alif / 6 harokat, 4 tempat: Al-An\'am 143 & 144, Yunus 59, An-Naml 59).',
        competency:
          'Santri menguasai seluruh 13 kaidah Hukum Mad beserta ukuran harokat/alif dan komentar resminya untuk Munaqosyah.',
        teachingTips:
          'Kelompokkan latihan berdasarkan ukuran panjang (2 harokat, 4 harokat, 1-3 alif, dan 6 harokat) agar mudah diingat.'
      }
    ]
  },
  {
    jilid: 'Munaqosyah',
    title: 'Munaqosyah Al-Qur\'an Metode Ummi (Ujian Akhir Standarisasi Tartil, Fashahah, Gharib & Tajwid)',
    totalPages: 1,
    description:
      'Tahap evaluasi komprehensif penjaminan mutu bacaan Al-Qur\'an santri yang telah menuntaskan Ummi Dewasa Jilid 1–3, Al-Qur\'an, Gharib (Hal 1–23), dan Tajwid Dasar (Hal 1–19).',
    keyTopics: [
      'Ujian Tilawah Tartil Al-Qur\'an (Surat Pilihan & Maqra\' Acak)',
      'Ujian Fashahah & Ketepatan Makharijul Huruf',
      'Ujian Komentar & Praktik Tajwid Dasar (Hal 1-19)',
      'Ujian Komentar & Praktik Gharib Musykilat (Hal 1-23)',
      'Penilaian Sertifikasi & Kesiapan Wisuda Tahfidz-Ummi'
    ],
    modules: [
      {
        pageRange: 'Uji Tartil',
        topicTitle: 'Uji Tilawah Tartil & Fashahah (Maqra\' Acak)',
        arabicExample: 'وَرَتِّلِ الْقُرْاٰنَ تَرْتِيْلًا ۝ اِنَّا سَنُلْقِيْ عَلَيْكَ قَوْلًا ثَقِيْلًا',
        rules:
          'Membaca mushaf pada maqra\' yang ditentukan penguji secara tartil sempurna, menjaga konsistensi ketukan panjang 1/2/3 ayunan, waqaf & ibtida\', serta kelenturan harakat.',
        competency:
          'Lulus Ujian Munaqosyah Tartil dengan nilai fashahah minimal 85 (Mumtaz / Jayyid Jiddan).',
        teachingTips:
          'Simulasi munaqosyah berulang, latih ketenangan santri membaca di hadapan dewan penguji, dan drill waqaf ibtida\'.'
      },
      {
        pageRange: 'Uji Ghorib & Tajwid',
        topicTitle: 'Uji Komentar Ghorib (Hal 1-23) & Komentar Tajwid Dasar (Hal 1-19)',
        arabicExample: 'مَجْر۪ىهَا • لَا تَأْمَنَّا • ءَا۬عْجَمِيٌّ • بِئْسَ الِاسْمُ  |  اَلدُّنْيَا • قُلْ آللّٰهُ',
        rules:
          'Menjawab pertanyaan acak seputar komentar Ghorib dan komentar Tajwid Dasar beserta contoh ayat dan letak suratnya secara fasih dan tepat.',
        competency:
          'Mampu menjelaskan seluruh komentar ghorib dan kaidah tajwid dasar tanpa kekeliruan.',
        teachingTips:
          'Gunakan kartu tanya jawab cepat komentar Ghorib & Tajwid sesuai Panduan Dasar Ummi.'
      }
    ]
  },
  {
    jilid: 'Tahfizh',
    title: 'Program Pembiasaan & Matrikulasi Tahfizh Al-Qur\'an Berkaidah Tartil Ummi',
    totalPages: 30,
    description:
      'Pembelajaran hafalan terstruktur Al-Qur\'an terintegrasi dengan Metode Ummi Dewasa, memastikan setiap hafalan ayat baru (ziyadah) dan pengulangan (muraja\'ah) memenuhi standar tartil fashahah serta tajwid mutqin.',
    keyTopics: [
      'Ziyadah Hafalan Baru (Sabaq) Berkaidah Ummi',
      'Muraja\'ah Harian Sabqi (Hafalan Terkini)',
      'Muraja\'ah Manzil (Penguatan Keseluruhan Juz)',
      'Tasmi\' Sekali Duduk 1/2 Juz s/d 1 Juz Penuh',
      'Standarisasi Mutqin & Kenaikan Tingkat Hafalan'
    ],
    modules: [
      {
        pageRange: 'Juz 30 (Juz \'Amma)',
        topicTitle: 'Ziyadah & Tasmi\' Juz 30 Mutqin',
        arabicExample: 'عَمَّ يَتَسَاۤءَلُوْنَ ۝ عَنِ النَّبَاِ الْعَظِيْمِ ۝ الَّذِيْ هُمْ فِيْهِ مُخْتَلِفُوْنَ',
        rules:
          'Menghafal surat demi surat dari An-Naba\' hingga An-Nas dengan tajwid tartil, kesempurnaan harakat, dan kejelasan waqaf akhir ayat.',
        competency:
          'Lulus tasmi\' sekali duduk Juz 30 minimal nilai 85 tanpa kesalahan fatal lahn jaliy.',
        teachingTips:
          'Gunakan metode sima\'i berulang, simak berpasangan, dan berikan evaluasi harian bertarget.'
      },
      {
        pageRange: 'Juz Lanjutan (1-29)',
        topicTitle: 'Ziyadah Juz Lanjutan & Muraja\'ah Berkelanjutan',
        arabicExample: 'الٓمٓ ۝ ذٰلِكَ الْكِتٰبُ لَا رَيْبَ ۛ فِيْهِ ۛ هُدًى لِّلْمُتَّقِيْنَ',
        rules:
          'Menambah hafalan pada juz target sesuai tingkatan santri, menjaga ritme muraja\'ah sabqi dan manzil secara tertib setiap halaqah.',
        competency:
          'Kelancaran setoran ziyadah harian minimal 1 halaman dan muraja\'ah 1/4 juz per halaqah.',
        teachingTips:
          'Pastikan sebelum santri menghafal mandiri, santri telah talaqqi membaca di depan guru agar makhraj dan harakat tidak keliru.'
      }
    ]
  }
];

export const INITIAL_MATERIALS: LearningMaterial[] = [
  // =========================================================================
  // BUKU UMMI DEWASA JILID 1 (= JILID 1 ANAK + JILID 2 ANAK)
  // =========================================================================
  {
    id: 'mat-ummi-1-1',
    title: 'Ummi Dewasa Jilid 1 (Jilid 1 Anak): Huruf Tunggal Hijaiyyah Fathah (A-Ba s/d Ya)',
    name: 'Ummi Dewasa Jilid 1 (Jilid 1 Anak): Huruf Tunggal Hijaiyyah Fathah (A-Ba s/d Ya)',
    category: 'Ummi',
    jilid: 'Jilid 1',
    level: 'Jilid 1',
    page: '1-10 (Jilid 1 Anak Hal 1-20/40)',
    description: 'Penanaman konsep huruf hijaiyyah fathah A-Ba serta nama-nama huruf hijaiyyah dari Alif hingga Ya.',
    content:
      '• Hal 1 / Peraga 1 (ا - ب): "Ini dibaca: A, Ini dibaca: BA"\n' +
      '• Hal 20 & 40 / Peraga 20 (ا ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل م ن و هـ ء ي): "Ini huruf Alif, ini huruf Ba\', dst."\n' +
      '• Kaidah: Dibaca langsung bunyi pendek 1 ketukan tegas tanpa mengeja.',
    targetCompetence: 'Mampu melafalkan 28 huruf hijaiyyah tunggal & sambung fathah serta menyebutkan nama hurufnya dengan tepat.'
  },
  {
    id: 'mat-ummi-1-2',
    title: 'Ummi Dewasa Jilid 1 (Jilid 2 Anak): Harakat A-I-U & Tanda Sama Dengan (=)',
    name: 'Ummi Dewasa Jilid 1 (Jilid 2 Anak): Harakat A-I-U & Tanda Sama Dengan (=)',
    category: 'Ummi',
    jilid: 'Jilid 1',
    level: 'Jilid 1',
    page: '11-22 (Jilid 2 Anak Hal 1-13)',
    description: 'Penanaman konsep harakat Fathah (A), Kasrah (I), Dhammah (U) serta cara membaca tanda sama dengan (=) pada huruf bersambung.',
    content:
      '• Hal 1 / Peraga 1 (اَ اِ اُ): "Ini dibaca: A, Ini dibaca: I, Ini dibaca: U"\n' +
      '• Hal 3 / Peraga 6 (بَ بِ بُ = بُبِبَ): "Jika ada tanda sama dengan, membacanya sama"\n' +
      '• Hal 5 / Peraga 10 (جَ جِ جُ = جُجِجَ): "Jika ada tanda sama dengan, membacanya sama"\n' +
      '• Hal 13 / Peraga 19 (يَ يِ يُ = يُيِيَ): "Jika ada tanda sama dengan, membacanya sama"',
    targetCompetence: 'Santri lancar melafalkan harakat A-I-U murni dan langsung membaca kata bersambung dengan prinsip tanda (=).'
  },
  {
    id: 'mat-ummi-1-3',
    title: 'Ummi Dewasa Jilid 1 (Jilid 2 Anak): Tanwin (Ban-Bin-Bun & Ta Marbuthah)',
    name: 'Ummi Dewasa Jilid 1 (Jilid 2 Anak): Tanwin (Ban-Bin-Bun & Ta Marbuthah)',
    category: 'Ummi',
    jilid: 'Jilid 1',
    level: 'Jilid 1',
    page: '23-32 (Jilid 2 Anak Hal 14-18)',
    description: 'Penanaman konsep bunyi Fathatain (-an), Kasratain (-in), Dhammatain (-un), serta persamaan tanwin pada Ta dan Ta Marbuthah.',
    content:
      '• Hal 14 / Peraga 21 (بًا - بٍ): "Ini dibaca: Ban, Ini dibaca: Bin"\n' +
      '• Hal 16 / Peraga 25 (بٌ): "Ini dibaca: Bun"\n' +
      '• Hal 18 / Peraga 32 (تًا تٍ تٌ = ةً ةٍ ةٌ): "Jika ada tanda sama dengan, membacanya sama: tan-tin-tun = tan-tin-tun"',
    targetCompetence: 'Mampu melafalkan tanwin -An, -In, -Un dengan tempo 1 ketukan tegas termasuk pada huruf Ta Marbuthah.'
  },
  {
    id: 'mat-ummi-1-4',
    title: 'Ummi Dewasa Jilid 1 (Jilid 2 Anak): Nama 6 Harakat Dasar & Angka Arab ١-٩',
    name: 'Ummi Dewasa Jilid 1 (Jilid 2 Anak): Nama 6 Harakat Dasar & Angka Arab ١-٩',
    category: 'Ummi',
    jilid: 'Jilid 1',
    level: 'Jilid 1',
    page: '33-40 (Jilid 2 Anak Hal 20-21)',
    description: 'Mengenal nama resmi harakat dasar, angka Arab 1-9 ke atas, dan evaluasi kenaikan ke Ummi Dewasa Jilid 2.',
    content:
      '• Hal 20 / Peraga 37 (َ  ِ  ُ  ً  ٍ  ٌ): "Ini harokat Fathah, ini harokat Kasroh, ini harokat Dhommah, ini harokat Fathatain, ini harokat Kasrotain, ini harokat Dhommatain"\n' +
      '• Hal 21 / Peraga 40 (٩ ٨ ٧ ٦ ٥ ٤ ٣ ٢ ١): "Ini angka satu, ini angka dua, dst."',
    targetCompetence: 'Lulus Munaqasyah Jilid 1 Dewasa (hafal 6 nama harakat, angka Arab, dan lancar membaca vokal A-I-U serta tanwin).'
  },

  // =========================================================================
  // BUKU UMMI DEWASA JILID 2 (= JILID 3 ANAK + JILID 4 ANAK)
  // =========================================================================
  {
    id: 'mat-ummi-2-1',
    title: 'Ummi Dewasa Jilid 2 (Jilid 3 Anak): Mad 1 Ayunan (Alif, Fathah Panjang, Ya\' Sukun, Kasroh Panjang)',
    name: 'Ummi Dewasa Jilid 2 (Jilid 3 Anak): Mad 1 Ayunan (Alif, Fathah Panjang, Ya\' Sukun, Kasroh Panjang)',
    category: 'Ummi',
    jilid: 'Jilid 2',
    level: 'Jilid 2',
    page: '1-10 (Jilid 3 Anak Hal 1-9)',
    description: 'Penanaman konsep bacaan panjang 1 ayunan pada fathah+alif, fathah panjang, kasroh+ya\' sukun, dan kasroh panjang.',
    content:
      '• Hal 1 / Peraga 1 (بَنَ - بَانَ # تَنَ - تَانَ): "Fathah diikuti Alif dibaca panjang 1 ayunan: Bana-baana # Tana-Taana"\n' +
      '• Hal 4 / Peraga 11 (يَتٰمَى = يَتَامَى): "Fathah panjang, dibaca panjang 1 ayunan: yataama = yataama"\n' +
      '• Hal 6 / Peraga 14 (بِنَ - بِيْنَ # تِنَ - تِيْنَ): "Kasroh diikuti Ya\' sukun, dibaca panjang 1 ayunan: Bina-biina # Tina-tiina"\n' +
      '• Hal 9 / Peraga 21 (هِ = هٖ = هِيْ): "Kasroh panjang, dibaca panjang 1 ayunan: Hii = Hii = Hii"',
    targetCompetence: 'Mampu menjaga kesamaan durasi panjang tepat 1 ayunan pada fathah dan kasrah.'
  },
  {
    id: 'mat-ummi-2-2',
    title: 'Ummi Dewasa Jilid 2 (Jilid 3 Anak): Dhommah+Wawu Sukun 1 Ayunan & Coret Panjang 2 Ayunan',
    name: 'Ummi Dewasa Jilid 2 (Jilid 3 Anak): Dhommah+Wawu Sukun 1 Ayunan & Coret Panjang 2 Ayunan',
    category: 'Ummi',
    jilid: 'Jilid 2',
    level: 'Jilid 2',
    page: '11-20 (Jilid 3 Anak Hal 11-18)',
    description: 'Penanaman konsep dhommah+wawu sukun (termasuk yang ada alifnya), dlommah panjang 1 ayunan, dan coret panjang 2 ayunan.',
    content:
      '• Hal 11 / Peraga 24 (بُنَ - بُوْنَ # تُنَ - تُوْنَ): "Dhommah diikuti Wawu sukun, dibaca panjang 1 ayunan: Buna-Buuna # Tuna-Tuuna"\n' +
      '• Hal 14 / Peraga 28 (هُ = هٗ = هُوْ): "Dlommah panjang, dibaca panjang 1 ayunan: Huu = Huu = Huu"\n' +
      '• Hal 16 / Peraga 31 (قَالُوْ = قَالُوْا): "Dlommah diikuti wawu sukun ada alifnya dibaca panjang 1 ayunan: Qooluu = Qooluu"\n' +
      '• Hal 18 / Peraga 35 (لِقَآءَنَا # إِلٰى أَجَلٍ): "Coret panjang dibaca panjang 2 ayunan: Liqooo-anaa # Ilaaa Ajalin"',
    targetCompetence: 'Mampu membedakan bacaan panjang 1 ayunan vs coret panjang 2 ayunan secara tepat.'
  },
  {
    id: 'mat-ummi-2-3',
    title: 'Ummi Dewasa Jilid 2 (Jilid 4 Anak): Huruf Sukun Ditekan (Lam, Tsa, Sin, Syin, Mim, Wawu, Ya\')',
    name: 'Ummi Dewasa Jilid 2 (Jilid 4 Anak): Huruf Sukun Ditekan (Lam, Tsa, Sin, Syin, Mim, Wawu, Ya\')',
    category: 'Ummi',
    jilid: 'Jilid 2',
    level: 'Jilid 2',
    page: '21-30 (Jilid 4 Anak Hal 1-7)',
    description: 'Penanaman konsep penekanan huruf sukun agar tidak memantul pada Lam, Tsa\', Sin, Syin, Mim, Wawu, dan Ya\'.',
    content:
      '• Hal 1-2 / Peraga 1-3: Lam sukun ditekan membacanya: Ha-Hal # Ti-Til | Mal = Mal # Fil = Fil\n' +
      '• Hal 3 / Peraga 5: Tsa\' sukun (mi-mits), Sin sukun (ta-tas), Syin sukun (tu-tusy) ditekan membacanya\n' +
      '• Hal 4 / Peraga 7: Mim sukun ditekan membacanya: a-am # ma-mam # sa-sam\n' +
      '• Hal 5 / Peraga 10 (أُ-أُوْ-أُوْنَ # أَ-أَوْ-أَوْنَ): Fathah diikuti wawu sukun ditekan membacanya: u-uu-uuna # a-au-auna\n' +
      '• Hal 7 / Peraga 14 (إِ-إِيْ-إِيْنَ # أَ-أَيْ-أَيْنَ): Fathah diikuti Ya\' sukun ditekan membacanya: i-ii-iina # a-ai-aina',
    targetCompetence: 'Mampu membaca huruf sukun non-qalqalah secara ditekan bersih tanpa pantulan tambahan.'
  },
  {
    id: 'mat-ummi-2-4',
    title: 'Ummi Dewasa Jilid 2 (Jilid 4 Anak): Sukun Ro, Ain, Ha/Kho/Hha, Ghoin, Ta/Fa/Kaf & Tasydid Ditekan',
    name: 'Ummi Dewasa Jilid 2 (Jilid 4 Anak): Sukun Ro, Ain, Ha/Kho/Hha, Ghoin, Ta/Fa/Kaf & Tasydid Ditekan',
    category: 'Ummi',
    jilid: 'Jilid 2',
    level: 'Jilid 2',
    page: '31-40 (Jilid 4 Anak Hal 8-18)',
    description: 'Penuntasan huruf sukun tenggorokan/lisan, huruf bertasydid ditekan membacanya, serta Munaqasyah kenaikan Jilid 3 Dewasa.',
    content:
      '• Hal 8-10: Ro\' sukun (ma-mar # mi-mir # mu-mur) & \'Ain sukun (ma-ma\' # mu-mu\') ditekan membacanya\n' +
      '• Hal 12-14: Ha\' (ya-yah), Kho\' (yu-yukh), Hha\' (ya-yahh), Ghoin (ya-yagh, yu-yugh, ma-magh), Ta\' (ya-yat), Fa\' (ya-yaf), Kaf (ya-yak) sukun ditekan membacanya\n' +
      '• Hal 16 / Peraga 32 (أَلَا = أَلَّا # بَلْ لَا = بَلَّا): "Setiap huruf bertasydid ditekan membacanya"\n' +
      '• Hal 18 / Peraga 36 (وَالشَّمْسِ): "Setiap huruf bertasydid, yang sebelumnya ada alif lam, ditekan membacanya"',
    targetCompetence: 'Lulus Munaqasyah Jilid 2 Dewasa dengan penguasaan mad 1-2 ayunan, sukun ditekan, dan tasydid ditekan.'
  },

  // =========================================================================
  // BUKU UMMI DEWASA JILID 3 (= JILID 5 ANAK + JILID 6 ANAK)
  // =========================================================================
  {
    id: 'mat-ummi-3-1',
    title: 'Ummi Dewasa Jilid 3 (Jilid 5 Anak): Kaidah Waqaf Lengkap (Hal 1 - 5)',
    name: 'Ummi Dewasa Jilid 3 (Jilid 5 Anak): Kaidah Waqaf Lengkap (Hal 1 - 5)',
    category: 'Ummi',
    jilid: 'Jilid 3',
    level: 'Jilid 3',
    page: '1-10 (Jilid 5 Anak Hal 1-5)',
    description: 'Penanaman konsep seluruh cara membaca waqaf di akhir ayat sesuai Panduan Dasar Jilid 5 Anak.',
    content:
      '• Hal 1 / Peraga 1: Harokat fathatain waqof dibaca panjang 1 ayunan (\'Aliiman ⬅ \'Aliimaa); fathah panjang waqof tetap 1 ayunan (Fatardloo).\n' +
      '• Hal 2 / Peraga 3: Selain fathatain waqof dibaca sukun; jika sebelum akhir panjang / ada fathah atau dhommah diikuti ya\'/wawu sukun dibaca panjang 2 ayunan (\'Aliimun ⬅ \'Aliiim; Khoufun ⬅ khouuuf).\n' +
      '• Hal 4 / Peraga 5: Jika huruf sebelum akhir dibaca pendek, maka waqof dibaca pendek (Rusulun ⬅ rusul; Khusrin ⬅ khusr).\n' +
      '• Hal 5 / Peraga 7: Ta\' marbuthoh waqof menjadi suara Ha\' sukun (Roodliyatan ⬅ roodliyah).',
    targetCompetence: 'Mampu membaca waqaf akhir ayat sesuai 5 pola kaidah Panduan Dasar Ummi secara refleks.'
  },
  {
    id: 'mat-ummi-3-2',
    title: 'Ummi Dewasa Jilid 3 (Jilid 5 Anak): Dengung Lama, Wawu Pendek, Lafadz Allah & Muqotho\'ah',
    name: 'Ummi Dewasa Jilid 3 (Jilid 5 Anak): Dengung Lama, Wawu Pendek, Lafadz Allah & Muqotho\'ah',
    category: 'Ummi',
    jilid: 'Jilid 3',
    level: 'Jilid 3',
    page: '11-20 (Jilid 5 Anak Hal 7-20)',
    description: 'Penanaman konsep bacaan dengung yang lama, wawu tanpa sukun, tafkhim/tarqiq Lafadz Allah, dan huruf muqotho\'ah.',
    content:
      '• Hal 7-13: Nun/Mim tasydid, Nun sukun/tanwin bertemu (ي ن م و) atau (ب), dan Mim sukun bertemu Mim dibaca dengung yang lama.\n' +
      '• Hal 14 / Peraga 27 (أُولٰئِكَ): Dlommah diikuti wawu tidak ada sukun dibaca pendek.\n' +
      '• Hal 17-18: Lafadz Allah didahului kasroh dibaca tarqiq/tipis (بِاللّٰهِ), didahului fathah/dlommah dibaca tafkhim/tebal (وَاللّٰهُ).\n' +
      '• Hal 19-20: Fathah panjang huruf muqotho\'ah (ح ي ط هـ ر) 1 ayunan; coret panjang muqotho\'ah (ن ق ص ع س ل ك) 3 ayunan.',
    targetCompetence: 'Santri konsisten membaca dengung lama, membedakan Lafadz Allah tebal/tipis, dan panjang huruf muqotho\'ah.'
  },
  {
    id: 'mat-ummi-3-3',
    title: 'Ummi Dewasa Jilid 3 (Jilid 6 Anak): Qolqolah (ق ط ب ج د & Tasydid Waqof) serta Tidak Dengung',
    name: 'Ummi Dewasa Jilid 3 (Jilid 6 Anak): Qolqolah (ق ط ب ج د & Tasydid Waqof) serta Tidak Dengung',
    category: 'Ummi',
    jilid: 'Jilid 3',
    level: 'Jilid 3',
    page: '21-30 (Jilid 6 Anak Hal 1-11)',
    description: 'Penanaman konsep pantulan Qolqolah biasa dan bertasydid saat waqof serta bacaan Nun sukun/tanwin tidak dengung.',
    content:
      '• Hal 1-3: Qof, Tho\', Ba\', Jim, Dal sukun dipantulkan membacanya (يَقْطَعُوْنَ - يَبْسُطُ - يَجْعَلُوْنَ - يَدْخُلُوْنَ).\n' +
      '• Hal 4 / Peraga 8 (وَتَبَّ - وَالْحَجِّ - بِالْحَقِّ): Ba\', Jim, Qof bertasydid yang dibaca waqof ditekan dan dipantulkan membacanya.\n' +
      '• Hal 5-11: Nun sukun atau tanwin bertemu Lam/Ro\' dan huruf halqi (ء هـ ح خ ع غ) dibaca tidak dengung.',
    targetCompetence: 'Mampu melafalkan pantulan qolqolah sughro & kubro bertasydid serta bacaan tidak dengung secara tegas.'
  },
  {
    id: 'mat-ummi-3-4',
    title: 'Ummi Dewasa Jilid 3 (Jilid 6 Anak): Coret Panjang+Tasydid 3 Ayunan, Nun Kecil, Anaa & Tanda Waqaf',
    name: 'Ummi Dewasa Jilid 3 (Jilid 6 Anak): Coret Panjang+Tasydid 3 Ayunan, Nun Kecil, Anaa & Tanda Waqaf',
    category: 'Ummi',
    jilid: 'Jilid 3',
    level: 'Jilid 3',
    page: '31-40 (Jilid 6 Anak Hal 12-20)',
    description: 'Penanaman konsep Mad Lazim 3 ayunan, Nun kecil (Iwadl), Anaa pendek, tanda waqaf/washol, serta Munaqasyah Akbar Khatam Ummi Dewasa.',
    content:
      '• Hal 12 / Peraga 28 (الْحَآقَّةُ): Coret panjang bertemu tasydid dibaca panjang 3 ayunan.\n' +
      '• Hal 13 / Peraga 29-30: Nun kecil di awal ayat tidak dibaca (نِ الَّذِيْ); di tengah ayat dibaca kasroh (مَثَلًا ۨ الْقَوْمُ).\n' +
      '• Hal 14 / Peraga 31 (أَنَا۠ - أَنَا): Anaa tulisannya panjang dibaca pendek.\n' +
      '• Hal 20 / Peraga 40: (مـ) Waqof Lazim harus berhenti; (ط قلى قف ج) tanda waqof sebaiknya berhenti; (صلى ق لا ز ص) tanda washol sebaiknya dibaca terus; (ۛ ۛ) Mu\'anaqoh berhenti di salah satu titik tiga.',
    targetCompetence: 'Lulus Munaqasyah Akbar Khatam Ummi Dewasa Jilid 1–3 dan resmi naik ke Tilawah Mushaf Al-Qur\'an.'
  },

  // =========================================================================
  // AL-QUR'AN
  // =========================================================================
  {
    id: 'mat-ummi-quran-1',
    title: 'Al-Qur\'an: Fashahah Tartil & Waqaf Ibtida\' 30 Juz',
    name: 'Al-Qur\'an: Fashahah Tartil & Waqaf Ibtida\' 30 Juz',
    category: 'Ummi',
    jilid: 'Al-Qur\'an',
    level: 'Al-Qur\'an',
    page: '1-604',
    description: 'Penerapan seluruh kaidah bahasa konsep Ummi Dewasa Jilid 1–3 pada mushaf Al-Qur\'an 30 Juz secara tartil.',
    content:
      '• Menerapkan seluruh kaidah Jilid 1–3 Ummi Dewasa secara terpadu.\n' +
      '• Menjaga ketukan panjang 1, 2, dan 3 ayunan, dengung lama vs tidak dengung, qolqolah, serta tanda waqaf/washol.\n' +
      '• Contoh Lafadz: الٓمٓ ۝ ذٰلِكَ الْكِتٰبُ لَا رَيْبَ ۛ فِيْهِ ۛ هُدًى لِّلْمُتَّقِيْنَ',
    targetCompetence: 'Mampu tilawah mandiri 30 juz Al-Qur\'an secara tartil, fasih, dan siap munaqasyah.'
  },

  // =========================================================================
  // PANDUAN DASAR KOMENTAR GHORIB DAN TAJWID (HAL 1 - 23)
  // =========================================================================
  {
    id: 'mat-gharib-1',
    title: 'Ghorib Hal 1 - 6: Anaa, Anaaba, Afa-in, Min Naba-i, Mala-ihim, Mi-ah & Litatluwa',
    name: 'Ghorib Hal 1 - 6: Anaa, Anaaba, Afa-in, Min Naba-i, Mala-ihim, Mi-ah & Litatluwa',
    category: 'Gharib',
    jilid: 'Gharib',
    level: 'Gharib',
    page: '1-6',
    description: 'Komentar resmi Ghorib Ummi halaman 1 s/d 6 beserta pengecualian panjang palsu.',
    content:
      '• Hal 1 (أَنَا - أَنَا۠): Semua tulisan Ana, Na-nya dibaca pendek; jika terpaksa waqof, tetap dibaca panjang 1 Alif.\n' +
      '• Hal 2 (أَنَابَ): Semua tulisan Ana, Na-nya dibaca pendek, kecuali Anaaba, Anaabuu, Anaasiiyya, Al Anaamila.\n' +
      '• Hal 4 (أَفَإِيْن / مِنْ نَبَإِيْ): Hati-hati, Fa-nya dibaca pendek / Ba-nya dibaca pendek.\n' +
      '• Hal 5 (مَلَائِهِمْ / مَلَائِهِ): Semua tulisan Mala-ihim & Mala-ihii, La-nya dibaca pendek.\n' +
      '• Hal 6 (مِائَتَيْنِ - مِائَةٌ): Hati-hati, Mi-nya dibaca pendek.\n' +
      '• Hal 6 (لِتَتْلُوا۟): Semua tulisan Wa yang diikuti alif, Wa-nya dibaca panjang, kecuali: Litatluwa, liyabluwa, liyarbuwa, wanabluwa, lan-nad\'uwa.',
    targetCompetence: 'Hafal seluruh komentar Ghorib Hal 1–6 dan tepat membaca huruf pendek di depan alif/ya\' tambahan.'
  },
  {
    id: 'mat-gharib-2',
    title: 'Ghorib Hal 9 - 13: Laakinnaa, Adh-dhunuuna, Ar-Rosuula, As-sabiila, Tsamuuda, Salaasila & Qowaariiro',
    name: 'Ghorib Hal 9 - 13: Laakinnaa, Adh-dhunuuna, Ar-Rosuula, As-sabiila, Tsamuuda, Salaasila & Qowaariiro',
    category: 'Gharib',
    jilid: 'Gharib',
    level: 'Gharib',
    page: '9-13',
    description: 'Komentar resmi Ghorib Ummi halaman 9 s/d 13 mengenai shifr mustathil saat waqof dan washol.',
    content:
      '• Hal 9: لٰكِنَّا۠ (Hati-hati Na-nya dibaca pendek); وَلٰكِنَّا (Hati-hati Na-nya tetap dibaca panjang).\n' +
      '• Hal 10 (الظُّنُوْنَا۠ هُنَالِكَ): Waqof Na panjang, washol Na pendek (Adh-dhunuuna hunaalika).\n' +
      '• Hal 11 (الرَّسُوْلَا۠ وَقَالُوْا / السَّبِيْلَا۠ رَبَّنَا): Waqof La panjang, washol La pendek.\n' +
      '• Hal 12 (ثَمُوْدَا۠): Da pendek, jika terpaksa waqof Da sukun (Tsamuud). (سَلَاسِلَا۠): Washol La pendek, jika terpaksa waqof boleh sukun atau panjang 1 alif (Salaasil - salaasilaa).\n' +
      '• Hal 13 (قَوَارِيْرَا۠): Akhir ayat 15 waqof Ro panjang; Awal ayat 16 (مِنْ فِضَّةٍ) Ro pendek; Washol kedua Ro pendek; Waqof di Qowaariiro kedua Ro dibaca sukun.',
    targetCompetence: 'Mampu mempraktikkan waqof dan washol yang benar pada seluruh ayat Ghorib Hal 9–13.'
  },
  {
    id: 'mat-gharib-3',
    title: 'Ghorib Hal 15 - 19: Shod/Sin, Awal Baroo-ah, Imalah, Isymam & Saktah (4 Tempat)',
    name: 'Ghorib Hal 15 - 19: Shod/Sin, Awal Baroo-ah, Imalah, Isymam & Saktah (4 Tempat)',
    category: 'Gharib',
    jilid: 'Gharib',
    level: 'Gharib',
    page: '15-19',
    description: 'Komentar resmi Ghorib Ummi halaman 15 s/d 19 tentang pergantian huruf Shod/Sin, Imalah, Isymam, dan 4 Saktah.',
    content:
      '• Hal 15 (يَبْصُطُ / بَصْطَةً): Tulisannya Shod, harus dibaca Sin.\n' +
      '• Hal 16: أَمْ هُمُ الْمُصَيْطِرُوْنَ (boleh Shod, boleh Sin); بِمُصَيْطِرٍ (tetap dibaca Shod).\n' +
      '• Hal 17 (بَرَآءَةٌ): Awal surat Baroo-ah / At-Taubah tidak boleh membaca basmalah.\n' +
      '• Hal 18: مَجْر۪ىهَا (Imalah: memiringkan fathah pada kasroh, Huud:41 juz 12); لَا تَأْمَنَّا (Isymam: bibir mecucu/moncong di tengah dengung isyarat dlommah, Yusuf:11 juz 12).\n' +
      '• Hal 19 (عِوَجًا ۜ قَيِّمًا): Saktah berhenti 1 alif tanpa bernafas di 4 tempat: Al-Kahfi 1-2, Yasin 52, Al-Qiyamah 27, Al-Muthoffifin 14.',
    targetCompetence: 'Hafal komentar dan tempat ayat Ghorib Hal 15–19 serta mampu melafalkannya dengan tepat.'
  },
  {
    id: 'mat-gharib-4',
    title: 'Ghorib Hal 21 - 23: Dlo\'fin/Dlu\'fin, Tas-hil, Washol Fissamaawaati\'tuunii & Bi\'salismu',
    name: 'Ghorib Hal 21 - 23: Dlo\'fin/Dlu\'fin, Tas-hil, Washol Fissamaawaati\'tuunii & Bi\'salismu',
    category: 'Gharib',
    jilid: 'Gharib',
    level: 'Gharib',
    page: '21-23',
    description: 'Komentar resmi Ghorib Ummi halaman 21 s/d 23 sebagai penutup materi Ghorib.',
    content:
      '• Hal 21 (ضَعْفٍ - ضَعْفًا): Dlo\'fin - dlo\'fan boleh dibaca dlu\'fin - dlu\'fan.\n' +
      '• Hal 21 (ءَا۬عْجَمِيٌّ): Bacaan Tas-hil, artinya meringankan bunyi hamzah yang kedua, contohnya di surat Fush-shilat ayat 44 juz 24.\n' +
      '• Hal 22 (فِي السَّمٰوٰتِ ائْتُوْنِيْ): Fissamaawaat - iituunii, jika dibaca washol: fissamaawaati\'tuunii.\n' +
      '• Hal 23 (بِئْسَ الِاسْمُ): Bi\'sal-ismu dibaca bi\'salismu.',
    targetCompetence: 'Tuntas seluruh 23 halaman komentar Ghorib Ummi dan siap menghadapi ujian Munaqosyah Ghorib.'
  },

  // =========================================================================
  // PANDUAN DASAR KOMENTAR TAJWID DASAR (HAL 1 - 19)
  // =========================================================================
  {
    id: 'mat-tajwid-1',
    title: 'Tajwid Hal 1 - 5: Hukum Nun Sukun/Tanwin (5 Hukum), Ghunnah & Hukum Mim Sukun',
    name: 'Tajwid Hal 1 - 5: Hukum Nun Sukun/Tanwin (5 Hukum), Ghunnah & Hukum Mim Sukun',
    category: 'Tajwid',
    jilid: 'Tajwid',
    level: 'Tajwid',
    page: '1-5',
    description: 'Komentar Tajwid Dasar Ummi Hal 1 s/d 5: Idh-har Halqi, Idghom Bighunnah/Bilaghunnah, Iqlab, Ikhfa\' Haqiqi, Ghunnah, Idz-har Syafawi & Idghom Mitsli.',
    content:
      '• Hal 1: Hukum Nun Sukun/Tanwin dibagi 5 (Idh-har Halqi, Idghom Bighunnah, Idghom Bilaghunnah, Iqlab, Ikhfa\' Haqiqi). Idh-har Halqi (ء هـ خ ع غ ح): Man Aamana # Ghoosiqin Idzaa waqoba.\n' +
      '• Hal 2: Idghom Bighunnah (ي ن م و): Man Yaquulu # Barqun Yaj\'aluuna. Idghom Bilaghunnah (ل ر): Min Robbihim # Ghofuurun Rokhiimun.\n' +
      '• Hal 3: Iqlab (ب): Min Ba\'dihii # Samii\'un Bashiirun. Ikhfa\' Haqiqi (15 huruf: ت ث ج د ذ ز س ش ص ض ط ظ ف ق ك): Jannaatin Tajrii # Syihaabun Tsaaqibun.\n' +
      '• Hal 5: Ghunnah (Nun/Mim tasydid): Anna # Innamaa # \'Amma # Mimmaa. Hukum Mim Sukun dibagi 3: Idz-har Syafawi (Wa Antum Ta\'lamuuna) & Idghom Mitsli (Wa minhum man Yaquulu).',
    targetCompetence: 'Hafal seluruh komentar Tajwid Hal 1–5 beserta pembagian huruf dan contoh bacaannya.'
  },
  {
    id: 'mat-tajwid-2',
    title: 'Tajwid Hal 6 - 8: Ikhfa\' Syafawi, Mutamatsilain/Mutajanisain/Mutaqooribain, Lafadz Allah, Qolqolah & Idz-har Wajib',
    name: 'Tajwid Hal 6 - 8: Ikhfa\' Syafawi, Mutamatsilain/Mutajanisain/Mutaqooribain, Lafadz Allah, Qolqolah & Idz-har Wajib',
    category: 'Tajwid',
    jilid: 'Tajwid',
    level: 'Tajwid',
    page: '6-8',
    description: 'Komentar Tajwid Dasar Ummi Hal 6 s/d 8 termasuk 7 pasangan Idghom Mutajanisain dan 4 tempat Idz-har Wajib.',
    content:
      '• Hal 6: Ikhfa\' Syafawi (Mim sukun+Ba\': Ya\'tashim Billaahi); Idghom Mutamatsilain (Idlrib bi \'ashooka); Idghom Mutajanisain (ت+ط, ط+ت, ت+د, د+ت, ث+ذ, ذ+ظ, ب+م: Aamanat Thoo-ifatun, La-in Basathta).\n' +
      '• Hal 7: Idghom Mutaqooribain (ق+ك Alam nakhluqkum, ل+ر Qul Robbi); Lafadz Allah (Tafkhim: Syahidalloohu # Tarqiq: Bismillaahi).\n' +
      '• Hal 8: Huruf Qolqolah 5 (Qof, Tho\', Ba\', Jim, Dal): Sughro (Yaq\'tho\'uuna) & Kubro (Idzaa waqob\'); Idz-har Wajib (4 tempat: Addunyaa, Bunyaanun, Shinwaanun, Qinwaanun).',
    targetCompetence: 'Hafal definisi & contoh Tajwid Hal 6–8 termasuk 4 tempat Idz-har Wajib dan pasangan Idghom.'
  },
  {
    id: 'mat-tajwid-3',
    title: 'Tajwid Hal 9 - 11: Hukum Ro\' (Tafkhim & Tarqiq) & Hukum Lam Ta\'rif',
    name: 'Tajwid Hal 9 - 11: Hukum Ro\' (Tafkhim & Tarqiq) & Hukum Lam Ta\'rif',
    category: 'Tajwid',
    jilid: 'Tajwid',
    level: 'Tajwid',
    page: '9-11',
    description: 'Komentar Tajwid Dasar Ummi Hal 9 s/d 11 tentang Ro\' tebal/tipis beserta 7 huruf Isti\'la\' dan 14 huruf Qomariyah/Syamsiyah.',
    content:
      '• Hal 9 (Ro\' Tafkhim): Ro\' fathah/tanwin, dlommah/tanwin, sukun didahului fathah/dlommah atau hamzah washol, sukun didahului kasroh bertemu 7 huruf isti\'la\' (خ ص ض ط ظ غ ق), Ro\' waqof didahului mati selain ya\' setelah fathah/dhommah.\n' +
      '• Hal 10 (Ro\' Tarqiq): Ro\' kasroh/tanwin (Rizqon # Syahrin), sukun didahului kasroh (Fir\'auna # Andzirhum), Ro\' waqof didahului ya\' sukun atau mati selain ya\' setelah kasroh.\n' +
      '• Hal 11 (Lam Ta\'rif): Idz-har Qomariyah 14 huruf (Al Bashiiru # Al Ghofuuru) & Idghom Syamsiyah 14 huruf (Wasy-syamsi # As-salaamu).',
    targetCompetence: 'Menguasai syarat Ro\' Tafkhim/Tarqiq dan daftar 14 huruf Qomariyah & Syamsiyah.'
  },
  {
    id: 'mat-tajwid-4',
    title: 'Tajwid Hal 12 - 19: Lengkap 13 Hukum Mad (Thobi\'i s/d Mad Farq)',
    name: 'Tajwid Hal 12 - 19: Lengkap 13 Hukum Mad (Thobi\'i s/d Mad Farq)',
    category: 'Tajwid',
    jilid: 'Tajwid',
    level: 'Tajwid',
    page: '12-19',
    description: 'Komentar lengkap seluruh Hukum Mad pada Panduan Dasar Tajwid Ummi halaman 12 s/d 19.',
    content:
      '• Hal 12-13: Huruf Mad (Alif, Wawu, Ya\'); Mad Thobi\'i (1 Alif/2 harokat: Qooluu); Mad Wajib Muttashil (1 kalimat, 2 alif/4 harokat: Idzaa jaaa-aka); Mad Jaiz Munfashil (lain kalimat, 2 alif/4 harokat: bimaaa-unzila).\n' +
      '• Hal 14-15: Mad \'Aridl Lissukun (1/2/3 alif: hisaaab); Mad \'Iwadl (1 alif/2 harokat: mubiinaa); Mad Shilah Qoshiroh (1 alif/2 harokat: Innahuu kaana).\n' +
      '• Hal 16-17: Mad Shilah Thowilah (2 alif/4 harokat: Dhohrihiii inna); Mad Badal (Aa, Ii, Uu 1 alif); Mad Tamkin (Annabiyyiina); Mad Lin (1/2/3 alif: khouuuf); Mad Lazim Mutsaqqol Kalimi (Waladl-dlooolliina 6 harokat); Mad Lazim Mukhoffaf Kalimi (Aaal-aana 6 harokat).\n' +
      '• Hal 18-19: Mad Lazim Mutsaqqol & Mukhoffaf Harfi (6 harokat); Mad Farq (6 harokat, 4 tempat: Al-An\'am 143-144, Yunus 59, An-Naml 59).',
    targetCompetence: 'Menguasai komentar dan panjang seluruh 13 Hukum Mad secara utuh.'
  },

  // =========================================================================
  // TAHSIN, MUNAQOSYAH & TAHFIZH
  // =========================================================================
  {
    id: 'mat-tahsin-1',
    title: 'Makharijul Huruf: Al-Halq (Tenggorokan)',
    name: 'Makharijul Huruf: Al-Halq (Tenggorokan)',
    category: 'Tahsin',
    level: 'Dasar',
    page: '1-15',
    description: 'Tempat keluarnya huruf dari tenggorokan bawah, tengah, dan atas.',
    content:
      'Kaidah Pokok:\n' +
      '• Aqshal Halq (Pangkal Tenggorokan): Hamzah (ء) & Ha besar (هـ).\n' +
      '• Wasathal Halq (Tengah Tenggorokan): \'Ain (ع) & Haa kecil (ح).\n' +
      '• Adnal Halq (Ujung Tenggorokan): Ghain (غ) & Kha (خ).',
    targetCompetence: 'Mampu membedakan artikulasi \'Ain dan Hamzah serta Haa dan Ha besar secara fasih.'
  },
  {
    id: 'mat-munaqosyah-1',
    title: 'Standarisasi Munaqosyah: Tilawah Tartil, Ghorib & Tajwid Dasar',
    name: 'Standarisasi Munaqosyah: Tilawah Tartil, Ghorib & Tajwid Dasar',
    category: 'Munaqosyah',
    jilid: 'Munaqosyah',
    level: 'Sertifikasi Akhir',
    page: '1',
    description: 'Panduan ujian akhir munaqosyah membaca Al-Qur\'an secara tartil, fashahah, komentar Ghorib (Hal 1-23), dan komentar Tajwid Dasar (Hal 1-19).',
    content:
      'Indikator Penilaian Munaqosyah:\n' +
      '• Ketukan mad konsisten 1, 2, dan 3 ayunan (2, 4, 5, 6 harokat).\n' +
      '• Penguasaan bahasa konsep Jilid 1–3 Ummi Dewasa.\n' +
      '• Ketepatan membaca & menjelaskan komentar Ghorib (Hal 1-23) serta Tajwid Dasar (Hal 1-19).',
    targetCompetence: 'Lulus Munaqosyah Ummi dengan predikat Mumtaz (A) dari tim munaqisy.'
  },
  {
    id: 'mat-tahfizh-1',
    title: 'Tahfizh Al-Qur\'an: Metode Sabaq & Sabqi Tartil Ummi',
    name: 'Tahfizh Al-Qur\'an: Metode Sabaq & Sabqi Tartil Ummi',
    category: 'Tahfizh',
    jilid: 'Tahfizh',
    level: 'Tahfizh Harian',
    page: '1-30',
    description: 'Panduan setoran hafalan baru (ziyadah) dan muraja\'ah terpadu dengan standar tajwid metode Ummi.',
    content:
      'Alur Setoran Tahfizh:\n' +
      '1. Talaqqi mandiri/dengan guru sebelum menghafal.\n' +
      '2. Ziyadah hafalan baru minimal 1 halaman/hari.\n' +
      '3. Sabqi: Muraja\'ah hafalan 5-7 hari terakhir.\n' +
      '4. Manzil: Muraja\'ah siklus juz terdahulu secara berkala.',
    targetCompetence: 'Hafalan Al-Qur\'an mutqin, tartil, dan fashih sesuai kaidah Ummi.'
  }
];

export interface UmmiDropdownMaterialOption {
  label: string;
  value: string;
  defaultPage?: number;
  group?: string;
}

/**
 * Daftar lengkap pilihan dropdown materi ajar Ummi Dewasa SMP
 * bersumber langsung dari PDF Panduan Dasar Bahasa Penanaman Konsep Ummi Foundation.
 */
export const UMMI_DROPDOWN_MATERIALS: Record<string, UmmiDropdownMaterialOption[]> = {
  'Jilid 1': [
    {
      group: 'Bagian 1 — Setara Jilid 1 Anak',
      label: 'Hal 1 / Peraga 1: Pengenalan Huruf Tunggal Fathah (ا - ب | A - Ba)',
      value: 'Pengenalan Huruf Tunggal Fathah: ا - ب (A - Ba) [Jilid 1 Anak Hal 1]',
      defaultPage: 1
    },
    {
      group: 'Bagian 1 — Setara Jilid 1 Anak',
      label: 'Hal 20 & 40 / Peraga 20: Nama-Nama Huruf Hijaiyyah (Alif s/d Ya\')',
      value: 'Nama-Nama Huruf Hijaiyyah Alif s/d Ya\' [Jilid 1 Anak Hal 20/40]',
      defaultPage: 10
    },
    {
      group: 'Bagian 2 — Setara Jilid 2 Anak',
      label: 'Hal 1 / Peraga 1: Harakat Fathah, Kasrah, Dhammah (اَ اِ اُ | A - I - U)',
      value: 'Harakat Fathah, Kasrah, Dhammah: اَ اِ اُ (A - I - U) [Jilid 2 Anak Hal 1]',
      defaultPage: 11
    },
    {
      group: 'Bagian 2 — Setara Jilid 2 Anak',
      label: 'Hal 3 / Peraga 6: Tanda Sama Dengan (=) Ba-Bi-Bu (بَ بِ بُ = بُبِبَ)',
      value: 'Tanda Sama Dengan (=): بَ بِ بُ = بُبِبَ [Jilid 2 Anak Hal 3]',
      defaultPage: 14
    },
    {
      group: 'Bagian 2 — Setara Jilid 2 Anak',
      label: 'Hal 5 / Peraga 10: Tanda Sama Dengan (=) Ja-Ji-Ju (جَ جِ جُ = جُجِجَ)',
      value: 'Tanda Sama Dengan (=): جَ جِ جُ = جُجِجَ [Jilid 2 Anak Hal 5]',
      defaultPage: 17
    },
    {
      group: 'Bagian 2 — Setara Jilid 2 Anak',
      label: 'Hal 13 / Peraga 19: Tanda Sama Dengan (=) Ya-Yi-Yu (يَ يِ يُ = يُيِيَ)',
      value: 'Tanda Sama Dengan (=): يَ يِ يُ = يُيِيَ [Jilid 2 Anak Hal 13]',
      defaultPage: 22
    },
    {
      group: 'Bagian 2 — Setara Jilid 2 Anak',
      label: 'Hal 14 / Peraga 21: Harakat Fathatain & Kasratain (بًا - بٍ | Ban - Bin)',
      value: 'Harakat Fathatain & Kasratain: بًا - بٍ (Ban - Bin) [Jilid 2 Anak Hal 14]',
      defaultPage: 24
    },
    {
      group: 'Bagian 2 — Setara Jilid 2 Anak',
      label: 'Hal 16 / Peraga 25: Harakat Dhammatain (بٌ | Bun)',
      value: 'Harakat Dhammatain: بٌ (Bun) [Jilid 2 Anak Hal 16]',
      defaultPage: 27
    },
    {
      group: 'Bagian 2 — Setara Jilid 2 Anak',
      label: 'Hal 18 / Peraga 32: Persamaan Tanwin Ta\' & Ta\' Marbuthah (تًا تٍ تٌ = ةً ةٍ ةٌ)',
      value: 'Persamaan Tanwin Ta\' & Ta\' Marbuthah: تًا تٍ تٌ = ةً ةٍ ةٌ [Jilid 2 Anak Hal 18]',
      defaultPage: 30
    },
    {
      group: 'Bagian 2 — Setara Jilid 2 Anak',
      label: 'Hal 20 / Peraga 37: Mengenal 6 Nama Harakat (Fathah s/d Dhommatain)',
      value: 'Mengenal 6 Nama Harakat: Fathah, Kasroh, Dhommah, Fathatain, Kasrotain, Dhommatain [Jilid 2 Anak Hal 20]',
      defaultPage: 34
    },
    {
      group: 'Bagian 2 — Setara Jilid 2 Anak',
      label: 'Hal 21 / Peraga 40: Mengenal Angka Arab (١ ٢ ٣ ٤ ٥ ٦ ٧ ٨ ٩)',
      value: 'Mengenal Angka Arab: ١ s/d ٩ [Jilid 2 Anak Hal 21]',
      defaultPage: 38
    },
    {
      group: 'Evaluasi Jilid 1 Dewasa',
      label: 'Hal 40: Munaqasyah Kenaikan Ummi Dewasa Jilid 1',
      value: 'Munaqasyah Kenaikan Ummi Dewasa Jilid 1 (Hal 40)',
      defaultPage: 40
    }
  ],
  'Jilid 2': [
    {
      group: 'Bagian 1 — Setara Jilid 3 Anak',
      label: 'Hal 1 / Peraga 1: Fathah + Alif Panjang 1 Ayunan (بَنَ - بَانَ # تَنَ - تَانَ)',
      value: 'Fathah Diikuti Alif Panjang 1 Ayunan: بَنَ - بَانَ [Jilid 3 Anak Hal 1]',
      defaultPage: 1
    },
    {
      group: 'Bagian 1 — Setara Jilid 3 Anak',
      label: 'Hal 4 / Peraga 11: Fathah Panjang 1 Ayunan (يَتٰمَى = يَتَامَى)',
      value: 'Fathah Panjang 1 Ayunan: يَتٰمَى = يَتَامَى [Jilid 3 Anak Hal 4]',
      defaultPage: 4
    },
    {
      group: 'Bagian 1 — Setara Jilid 3 Anak',
      label: 'Hal 6 / Peraga 14: Kasroh + Ya\' Sukun Panjang 1 Ayunan (بِنَ - بِيْنَ)',
      value: 'Kasroh Diikuti Ya\' Sukun Panjang 1 Ayunan: بِنَ - بِيْنَ [Jilid 3 Anak Hal 6]',
      defaultPage: 6
    },
    {
      group: 'Bagian 1 — Setara Jilid 3 Anak',
      label: 'Hal 9 / Peraga 21: Kasroh Panjang 1 Ayunan (هِ = هٖ = هِيْ)',
      value: 'Kasroh Panjang 1 Ayunan: هِ = هٖ = هِيْ [Jilid 3 Anak Hal 9]',
      defaultPage: 9
    },
    {
      group: 'Bagian 1 — Setara Jilid 3 Anak',
      label: 'Hal 11 / Peraga 24: Dhommah + Wawu Sukun 1 Ayunan (بُنَ - بُوْنَ)',
      value: 'Dhommah Diikuti Wawu Sukun Panjang 1 Ayunan: بُنَ - بُوْنَ [Jilid 3 Anak Hal 11]',
      defaultPage: 11
    },
    {
      group: 'Bagian 1 — Setara Jilid 3 Anak',
      label: 'Hal 14 / Peraga 28: Dlommah Panjang 1 Ayunan (هُ = هٗ = هُوْ)',
      value: 'Dlommah Panjang 1 Ayunan: هُ = هٗ = هُوْ [Jilid 3 Anak Hal 14]',
      defaultPage: 14
    },
    {
      group: 'Bagian 1 — Setara Jilid 3 Anak',
      label: 'Hal 16 / Peraga 31: Dlommah + Wawu Sukun Ada Alifnya 1 Ayunan (قَالُوْ = قَالُوْا)',
      value: 'Dlommah + Wawu Sukun Ada Alifnya 1 Ayunan: قَالُوْ = قَالُوْا [Jilid 3 Anak Hal 16]',
      defaultPage: 16
    },
    {
      group: 'Bagian 1 — Setara Jilid 3 Anak',
      label: 'Hal 18 / Peraga 35: Coret Panjang Dibaca Panjang 2 Ayunan (لِقَآءَنَا # إِلٰى أَجَلٍ)',
      value: 'Coret Panjang Dibaca Panjang 2 Ayunan: لِقَآءَنَا # إِلٰى أَجَلٍ [Jilid 3 Anak Hal 18]',
      defaultPage: 18
    },
    {
      group: 'Bagian 2 — Setara Jilid 4 Anak',
      label: 'Hal 1 / Peraga 1: Lam Sukun Ditekan Membacanya (هَـ - هَلْ # تِ - تِلْ)',
      value: 'Lam Sukun Ditekan Membacanya: هَـ - هَلْ # تِ - تِلْ [Jilid 4 Anak Hal 1]',
      defaultPage: 21
    },
    {
      group: 'Bagian 2 — Setara Jilid 4 Anak',
      label: 'Hal 2 / Peraga 3: Lam Sukun Sebelumnya Ada Alif Ditekan (مَا الْ = مَلْ # فِي الْ = فِلْ)',
      value: 'Lam Sukun Sebelumnya Ada Alif Ditekan: مَا الْ = مَلْ # فِي الْ = فِلْ [Jilid 4 Anak Hal 2]',
      defaultPage: 22
    },
    {
      group: 'Bagian 2 — Setara Jilid 4 Anak',
      label: 'Hal 3 / Peraga 5: Tsa\', Sin, Syin Sukun Ditekan (مِثْ - تَسْ - تُشْ)',
      value: 'Tsa\', Sin, Syin Sukun Ditekan Membacanya: مِثْ - تَسْ - تُشْ [Jilid 4 Anak Hal 3]',
      defaultPage: 23
    },
    {
      group: 'Bagian 2 — Setara Jilid 4 Anak',
      label: 'Hal 4 / Peraga 7: Mim Sukun Ditekan Membacanya (أَمْ - مَمْ - سَمْ)',
      value: 'Mim Sukun Ditekan Membacanya: أَمْ - مَمْ - سَمْ [Jilid 4 Anak Hal 4]',
      defaultPage: 24
    },
    {
      group: 'Bagian 2 — Setara Jilid 4 Anak',
      label: 'Hal 5 / Peraga 10: Fathah/Dhommah Diikuti Wawu Sukun Ditekan (أُوْنَ # أَوْنَ)',
      value: 'Fathah/Dhommah Diikuti Wawu Sukun Ditekan: أُوْنَ # أَوْنَ [Jilid 4 Anak Hal 5]',
      defaultPage: 26
    },
    {
      group: 'Bagian 2 — Setara Jilid 4 Anak',
      label: 'Hal 7 / Peraga 14: Kasrah/Fathah Diikuti Ya\' Sukun Ditekan (إِيْنَ # أَيْنَ)',
      value: 'Kasrah/Fathah Diikuti Ya\' Sukun Ditekan: إِيْنَ # أَيْنَ [Jilid 4 Anak Hal 7]',
      defaultPage: 28
    },
    {
      group: 'Bagian 2 — Setara Jilid 4 Anak',
      label: 'Hal 8 / Peraga 17: Ro\' Sukun Ditekan Membacanya (مَرْ - مِرْ - مُرْ)',
      value: 'Ro\' Sukun Ditekan Membacanya: مَرْ - مِرْ - مُرْ [Jilid 4 Anak Hal 8]',
      defaultPage: 30
    },
    {
      group: 'Bagian 2 — Setara Jilid 4 Anak',
      label: 'Hal 10 / Peraga 21: \'Ain Sukun Ditekan Membacanya (مَعْ - مُعْ)',
      value: '\'Ain Sukun Ditekan Membacanya: مَعْ - مُعْ [Jilid 4 Anak Hal 10]',
      defaultPage: 32
    },
    {
      group: 'Bagian 2 — Setara Jilid 4 Anak',
      label: 'Hal 12 / Peraga 24: Ha\', Kho\', Hha\' Sukun Ditekan (يَهْ - يُخْ - يَحْ)',
      value: 'Ha\', Kho\', Hha\' Sukun Ditekan Membacanya: يَهْ - يُخْ - يَحْ [Jilid 4 Anak Hal 12]',
      defaultPage: 33
    },
    {
      group: 'Bagian 2 — Setara Jilid 4 Anak',
      label: 'Hal 13 / Peraga 27: Ghoin Sukun Ditekan Membacanya (يَغْ - يُغْ - مَغْ)',
      value: 'Ghoin Sukun Ditekan Membacanya: يَغْ - يُغْ - مَغْ [Jilid 4 Anak Hal 13]',
      defaultPage: 34
    },
    {
      group: 'Bagian 2 — Setara Jilid 4 Anak',
      label: 'Hal 14 / Peraga 29: Ta\', Fa\', Kaf Sukun Ditekan (يَتْ - يَفْ - يَكْ)',
      value: 'Ta\', Fa\', Kaf Sukun Ditekan Membacanya: يَتْ - يَفْ - يَكْ [Jilid 4 Anak Hal 14]',
      defaultPage: 35
    },
    {
      group: 'Bagian 2 — Setara Jilid 4 Anak',
      label: 'Hal 16 / Peraga 32: Setiap Huruf Bertasydid Ditekan (أَلَا = أَلَّا # بَلْ لَا = بَلَّا)',
      value: 'Setiap Huruf Bertasydid Ditekan Membacanya: أَلَّا # بَلَّا [Jilid 4 Anak Hal 16]',
      defaultPage: 37
    },
    {
      group: 'Bagian 2 — Setara Jilid 4 Anak',
      label: 'Hal 18 / Peraga 36: Tasydid Sebelumnya Ada Alif Lam Ditekan (وَالشَّمْسِ)',
      value: 'Tasydid Sebelumnya Ada Alif Lam Ditekan: وَالشَّمْسِ [Jilid 4 Anak Hal 18]',
      defaultPage: 39
    },
    {
      group: 'Evaluasi Jilid 2 Dewasa',
      label: 'Hal 40: Munaqasyah Kenaikan Ummi Dewasa Jilid 2',
      value: 'Munaqasyah Kenaikan Ummi Dewasa Jilid 2 (Hal 40)',
      defaultPage: 40
    }
  ],
  'Jilid 3': [
    {
      group: 'Bagian 1 — Setara Jilid 5 Anak',
      label: 'Hal 1 / Peraga 1: Waqof Fathatain & Fathah Panjang 1 Ayunan (عَلِيْمًا ⬅ عَلِيْمَا | فَتَرْضَى)',
      value: 'Waqof Fathatain & Fathah Panjang 1 Ayunan (\'Aliimaa & Fatardloo) [Jilid 5 Anak Hal 1]',
      defaultPage: 1
    },
    {
      group: 'Bagian 1 — Setara Jilid 5 Anak',
      label: 'Hal 2 / Peraga 3: Waqof Selain Fathatain Panjang 2 Ayunan (عَلِيْمٌ ⬅ عَلِيْمْ | خَوْفٌ ⬅ خَوْفْ)',
      value: 'Waqof Sukun Sebelum Akhir Panjang / Ya\'-Wawu Sukun 2 Ayunan (\'Aliiim & Khouuuf) [Jilid 5 Anak Hal 2]',
      defaultPage: 3
    },
    {
      group: 'Bagian 1 — Setara Jilid 5 Anak',
      label: 'Hal 4 / Peraga 5: Waqof Selain Fathatain Pendek (رُسُلٌ ⬅ رُسُلْ | خُسْرٍ ⬅ خُسْرْ)',
      value: 'Waqof Sukun Sebelum Akhir Pendek Dibaca Pendek (Rusul & Khusr) [Jilid 5 Anak Hal 4]',
      defaultPage: 5
    },
    {
      group: 'Bagian 1 — Setara Jilid 5 Anak',
      label: 'Hal 5 / Peraga 7: Ta\' Marbuthoh Waqof Menjadi Ha\' Sukun (رَاضِيَةً ⬅ رَاضِيَهْ)',
      value: 'Ta\' Marbuthoh Waqof Menjadi Suara Ha\' Sukun (Roodliyah) [Jilid 5 Anak Hal 5]',
      defaultPage: 7
    },
    {
      group: 'Bagian 1 — Setara Jilid 5 Anak',
      label: 'Hal 7 / Peraga 8: Nun & Mim Tasydid Dibaca Dengung Lama (إِنَّ - مِنَّا # ثُمَّ - مِمَّا)',
      value: 'Nun & Mim Tasydid Dibaca Dengung Lama (إِنَّ - ثُمَّ) [Jilid 5 Anak Hal 7]',
      defaultPage: 9
    },
    {
      group: 'Bagian 1 — Setara Jilid 5 Anak',
      label: 'Hal 8 / Peraga 12: Nun Sukun / Tanwin Bertemu ي ن م و Dengung Lama',
      value: 'Nun Sukun / Tanwin Bertemu Ya, Nun, Mim, Wawu Dibaca Dengung Lama [Jilid 5 Anak Hal 8]',
      defaultPage: 11
    },
    {
      group: 'Bagian 1 — Setara Jilid 5 Anak',
      label: 'Hal 11 / Peraga 21: Mim Sukun Bertemu Mim Dibaca Dengung Lama (مِنْهُمْ مَنْ)',
      value: 'Mim Sukun Bertemu Mim Dibaca Dengung Lama (مِنْهُمْ مَنْ) [Jilid 5 Anak Hal 11]',
      defaultPage: 13
    },
    {
      group: 'Bagian 1 — Setara Jilid 5 Anak',
      label: 'Hal 13 / Peraga 25: Nun Sukun / Tanwin Bertemu Ba\' Dengung Lama (مِنْ بَعْدِ)',
      value: 'Nun Sukun / Tanwin Bertemu Ba\' Dibaca Dengung Lama (مِنْ بَعْدِ) [Jilid 5 Anak Hal 13]',
      defaultPage: 15
    },
    {
      group: 'Bagian 1 — Setara Jilid 5 Anak',
      label: 'Hal 14 / Peraga 27: Dlommah + Wawu Tanpa Sukun Dibaca Pendek (أُولٰئِكَ)',
      value: 'Dlommah Diikuti Wawu Tanpa Sukun Dibaca Pendek (أُولٰئِكَ) [Jilid 5 Anak Hal 14]',
      defaultPage: 16
    },
    {
      group: 'Bagian 1 — Setara Jilid 5 Anak',
      label: 'Hal 17 / Peraga 31: Lafadz Allah Didahului Kasroh Dibaca Tarqiq / Tipis (بِاللّٰهِ)',
      value: 'Lafadz Allah Didahului Kasroh Dibaca Tarqiq / Tipis (بِاللّٰهِ) [Jilid 5 Anak Hal 17]',
      defaultPage: 17
    },
    {
      group: 'Bagian 1 — Setara Jilid 5 Anak',
      label: 'Hal 18 / Peraga 34: Lafadz Allah Didahului Fathah/Dlommah Dibaca Tafkhim / Tebal (وَاللّٰهُ)',
      value: 'Lafadz Allah Didahului Fathah/Dlommah Dibaca Tafkhim / Tebal (وَاللّٰهُ) [Jilid 5 Anak Hal 18]',
      defaultPage: 18
    },
    {
      group: 'Bagian 1 — Setara Jilid 5 Anak',
      label: 'Hal 19 / Peraga 36: Fathah Panjang Huruf Muqotho\'ah 1 Ayunan (ح ي ط هـ ر)',
      value: 'Fathah Panjang Huruf Muqotho\'ah 1 Ayunan (ح ي ط هـ ر) [Jilid 5 Anak Hal 19]',
      defaultPage: 19
    },
    {
      group: 'Bagian 1 — Setara Jilid 5 Anak',
      label: 'Hal 20 & 40 / Peraga 37: Coret Panjang Huruf Muqotho\'ah 3 Ayunan (ن ق ص ع س ل ك)',
      value: 'Coret Panjang Huruf Muqotho\'ah 3 Ayunan (ن ق ص ع س ل ك) [Jilid 5 Anak Hal 20]',
      defaultPage: 20
    },
    {
      group: 'Bagian 2 — Setara Jilid 6 Anak',
      label: 'Hal 1-3 / Peraga 1-6: Qof, Tho\', Ba\', Jim, Dal Sukun Dipantulkan (قْ طْ بْ جْ دْ)',
      value: 'Pantulan Qolqolah: Qof, Tho\', Ba\', Jim, Dal Sukun [Jilid 6 Anak Hal 1-3]',
      defaultPage: 22
    },
    {
      group: 'Bagian 2 — Setara Jilid 6 Anak',
      label: 'Hal 4 / Peraga 8: Ba\', Jim, Qof Bertasydid Waqof Ditekan & Dipantulkan (وَتَبَّ - وَالْحَجِّ - بِالْحَقِّ)',
      value: 'Ba\', Jim, Qof Bertasydid Waqof Ditekan & Dipantulkan (وَتَبَّ - وَالْحَجِّ - بِالْحَقِّ) [Jilid 6 Anak Hal 4]',
      defaultPage: 25
    },
    {
      group: 'Bagian 2 — Setara Jilid 6 Anak',
      label: 'Hal 5 / Peraga 9: Nun Sukun / Tanwin Bertemu Lam atau Ro\' Tidak Dengung',
      value: 'Nun Sukun / Tanwin Bertemu Lam atau Ro\' Dibaca Tidak Dengung [Jilid 6 Anak Hal 5]',
      defaultPage: 27
    },
    {
      group: 'Bagian 2 — Setara Jilid 6 Anak',
      label: 'Hal 7-11 / Peraga 13-24: Nun Sukun / Tanwin Bertemu Huruf Halqi (ء هـ ح خ ع غ) Tidak Dengung',
      value: 'Nun Sukun / Tanwin Bertemu Hamzah, Ha\', Hha\', Kho\', \'Ain, Ghoin Tidak Dengung [Jilid 6 Anak Hal 7-11]',
      defaultPage: 29
    },
    {
      group: 'Bagian 2 — Setara Jilid 6 Anak',
      label: 'Hal 12 / Peraga 28: Coret Panjang Bertemu Tasydid Panjang 3 Ayunan (الْحَآقَّةُ)',
      value: 'Coret Panjang Bertemu Tasydid Panjang 3 Ayunan (الْحَآقَّةُ) [Jilid 6 Anak Hal 12]',
      defaultPage: 33
    },
    {
      group: 'Bagian 2 — Setara Jilid 6 Anak',
      label: 'Hal 13 / Peraga 29-30: Nun Kecil Awal Ayat Tidak Dibaca & Tengah Ayat Kasroh',
      value: 'Nun Kecil Awal Ayat Tidak Dibaca (نِ الَّذِيْ) & Tengah Ayat Dibaca Kasroh (مَثَلًا ۨ الْقَوْمُ) [Jilid 6 Anak Hal 13]',
      defaultPage: 35
    },
    {
      group: 'Bagian 2 — Setara Jilid 6 Anak',
      label: 'Hal 14 / Peraga 31: Anaa Tulisannya Panjang Dibaca Pendek (أَنَا۠ - أَنَا)',
      value: 'Anaa Tulisannya Panjang Dibaca Pendek (أَنَا۠) [Jilid 6 Anak Hal 14]',
      defaultPage: 37
    },
    {
      group: 'Bagian 2 — Setara Jilid 6 Anak',
      label: 'Hal 20 / Peraga 40: Tanda Waqof Lazim (مـ), Waqof, Washol, & Mu\'anaqoh (ۛ ۛ)',
      value: 'Tanda Waqof Lazim (مـ), Waqof (ط قلى قف ج), Washol (صلى ق لا ز ص), & Mu\'anaqoh (ۛ ۛ) [Jilid 6 Anak Hal 20]',
      defaultPage: 40
    },
    {
      group: 'Evaluasi Jilid 3 Dewasa',
      label: 'Hal 40: Munaqasyah Akbar Khatam Ummi Dewasa Jilid 1 - 3',
      value: 'Munaqasyah Akbar Khatam Ummi Dewasa Jilid 1 - 3 (Hal 40)',
      defaultPage: 40
    }
  ],
  'Al-Qur\'an': [
    {
      group: 'Tilawah Al-Qur\'an',
      label: 'Tilawah Tartil Mushaf Al-Qur\'an (Penerapan Kaidah Jilid 1-3 Dewasa)',
      value: 'Tilawah Tartil Mushaf Al-Qur\'an (Penerapan Kaidah Ummi Dewasa)',
      defaultPage: 1
    },
    {
      group: 'Tilawah Al-Qur\'an',
      label: 'Pemantapan Fashahah, Makharijul Huruf & Ketukan Mad',
      value: 'Pemantapan Fashahah, Makharijul Huruf & Ketukan Mad',
      defaultPage: 1
    },
    {
      group: 'Tilawah Al-Qur\'an',
      label: 'Penguasaan Waqaf & Ibtida\' pada Ayat Panjang',
      value: 'Penguasaan Waqaf & Ibtida\' pada Ayat Panjang',
      defaultPage: 1
    },
    {
      group: 'Tilawah Al-Qur\'an',
      label: 'Simulasi Khatam & Pra-Munaqosyah Tartil 30 Juz',
      value: 'Simulasi Khatam & Pra-Munaqosyah Tartil 30 Juz',
      defaultPage: 1
    }
  ],
  'Gharib': [
    {
      group: 'Komentar Ghorib Hal 1 - 6',
      label: 'Hal 1: أَنَا - أَنَا۠ (Na Dibaca Pendek, Terpaksa Waqof Panjang 1 Alif)',
      value: 'Ghorib Hal 1: Semua tulisan Ana, Na-nya dibaca pendek (terpaksa waqof panjang 1 Alif)',
      defaultPage: 1
    },
    {
      group: 'Komentar Ghorib Hal 1 - 6',
      label: 'Hal 2: أَنَابَ (Pengecualian Ana: Anaaba, Anaabuu, Anaasiiyya, Al Anaamila)',
      value: 'Ghorib Hal 2: Pengecualian Ana (Anaaba, Anaabuu, Anaasiiyya, Al Anaamila)',
      defaultPage: 2
    },
    {
      group: 'Komentar Ghorib Hal 1 - 6',
      label: 'Hal 4: أَفَإِيْن (Fa Pendek) & مِنْ نَبَإِيْ (Ba Pendek)',
      value: 'Ghorib Hal 4: أَفَإِيْن (Fa-nya pendek) & مِنْ نَبَإِيْ (Ba-nya pendek)',
      defaultPage: 4
    },
    {
      group: 'Komentar Ghorib Hal 1 - 6',
      label: 'Hal 5: مَلَائِهِمْ & مَلَائِهِ (La-nya Dibaca Pendek)',
      value: 'Ghorib Hal 5: Semua tulisan Mala-ihim & Mala-ihii, La-nya dibaca pendek',
      defaultPage: 5
    },
    {
      group: 'Komentar Ghorib Hal 1 - 6',
      label: 'Hal 6: مِائَةٌ - مِائَتَيْنِ (Mi Pendek) & Pengecualian Wa+Alif (Litatluwa, dll)',
      value: 'Ghorib Hal 6: Mi-atain/Mi-ah (Mi pendek) & Pengecualian Wa diikuti alif (Litatluwa, liyabluwa, liyarbuwa, wanabluwa, lan-nad\'uwa)',
      defaultPage: 6
    },
    {
      group: 'Komentar Ghorib Hal 9 - 13',
      label: 'Hal 9: لٰكِنَّا۠ (Na Pendek) vs وَلٰكِنَّا (Na Tetap Panjang)',
      value: 'Ghorib Hal 9: لٰكِنَّا۠ (Na pendek) vs وَلٰكِنَّا (Na tetap dibaca panjang)',
      defaultPage: 9
    },
    {
      group: 'Komentar Ghorib Hal 9 - 13',
      label: 'Hal 10: الظُّنُوْنَا۠ هُنَالِكَ (Waqof Panjang, Washol Pendek)',
      value: 'Ghorib Hal 10: Adh-dhunuuna hunaalika (Waqof Na panjang, Washol Na pendek)',
      defaultPage: 10
    },
    {
      group: 'Komentar Ghorib Hal 9 - 13',
      label: 'Hal 11: الرَّسُوْلَا۠ وَقَالُوْا & السَّبِيْلَا۠ رَبَّنَا (Waqof Panjang, Washol Pendek)',
      value: 'Ghorib Hal 11: Ar-Rosuula waqooluu & As-sabiila robbanaa (Waqof La panjang, Washol La pendek)',
      defaultPage: 11
    },
    {
      group: 'Komentar Ghorib Hal 9 - 13',
      label: 'Hal 12: ثَمُوْدَا۠ (Da Pendek/Waqof Sukun) & سَلَاسِلَا۠ (Washol Pendek/Waqof Sukun atau Panjang)',
      value: 'Ghorib Hal 12: Tsamuuda (Da pendek, waqof sukun) & Salaasila (washol pendek, waqof sukun/panjang 1 alif)',
      defaultPage: 12
    },
    {
      group: 'Komentar Ghorib Hal 9 - 13',
      label: 'Hal 13: قَوَارِيْرَا۠ Ayat 15 & Ayat 16 (Aturan Waqof & Washol Ro\')',
      value: 'Ghorib Hal 13: Qowaariiroo Ayat 15 & 16 (Waqof ayat 15 Ro panjang, awal ayat 16/washol pendek, waqof ke-2 sukun)',
      defaultPage: 13
    },
    {
      group: 'Komentar Ghorib Hal 15 - 19',
      label: 'Hal 15: يَبْصُطُ & بَصْطَةً (Tulisannya Shod, Harus Dibaca Sin)',
      value: 'Ghorib Hal 15: Yabshuthu & Bashthoh (Tulisannya Shod, harus dibaca Sin)',
      defaultPage: 15
    },
    {
      group: 'Komentar Ghorib Hal 15 - 19',
      label: 'Hal 16: أَمْ هُمُ الْمُصَيْطِرُوْنَ (Boleh Shod/Sin) vs بِمُصَيْطِرٍ (Tetap Shod)',
      value: 'Ghorib Hal 16: Al Mushoithiruun (boleh Shod/Sin) vs Bimushoithir (tetap dibaca Shod)',
      defaultPage: 16
    },
    {
      group: 'Komentar Ghorib Hal 15 - 19',
      label: 'Hal 17: بَرَآءَةٌ (Awal Surat At-Taubah Tidak Boleh Membaca Basmalah)',
      value: 'Ghorib Hal 17: Awal surat Baroo-ah / At-Taubah tidak boleh membaca basmalah',
      defaultPage: 17
    },
    {
      group: 'Komentar Ghorib Hal 15 - 19',
      label: 'Hal 18: مَجْر۪ىهَا (Imalah - QS. Huud: 41 Juz 12)',
      value: 'Ghorib Hal 18: Imalah pada مَجْر۪ىهَا (QS. Huud: 41 Juz 12)',
      defaultPage: 18
    },
    {
      group: 'Komentar Ghorib Hal 15 - 19',
      label: 'Hal 18: لَا تَأْمَنَّا (Isymam - QS. Yusuf: 11 Juz 12)',
      value: 'Ghorib Hal 18: Isymam pada لَا تَأْمَنَّا (QS. Yusuf: 11 Juz 12)',
      defaultPage: 18
    },
    {
      group: 'Komentar Ghorib Hal 15 - 19',
      label: 'Hal 19: عِوَجًا ۜ قَيِّمًا (Saktah - 4 Tempat: Al-Kahfi, Yasin, Al-Qiyamah, Al-Muthoffifin)',
      value: 'Ghorib Hal 19: Bacaan Saktah (4 Tempat: Al-Kahfi 1-2, Yasin 52, Al-Qiyamah 27, Al-Muthoffifin 14)',
      defaultPage: 19
    },
    {
      group: 'Komentar Ghorib Hal 21 - 23',
      label: 'Hal 21: ضَعْفٍ - ضَعْفًا (Boleh Dibaca Dlo\'fin/Dlu\'fin) & ءَا۬عْجَمِيٌّ (Tas-hil Fush-shilat: 44)',
      value: 'Ghorib Hal 21: Dlo\'fin/Dlu\'fin & Tas-hil ءَا۬عْجَمِيٌّ (QS. Fush-shilat: 44 Juz 24)',
      defaultPage: 21
    },
    {
      group: 'Komentar Ghorib Hal 21 - 23',
      label: 'Hal 22: فِي السَّمٰوٰتِ ائْتُوْنِيْ (Washol Dibaca Fissamaawaati\'tuunii)',
      value: 'Ghorib Hal 22: Fissamaawaat - iituunii (Washol: fissamaawaati\'tuunii)',
      defaultPage: 22
    },
    {
      group: 'Komentar Ghorib Hal 21 - 23',
      label: 'Hal 23: بِئْسَ الِاسْمُ (Bi\'sal-ismu Dibaca Bi\'salismu)',
      value: 'Ghorib Hal 23: بِئْسَ الِاسْمُ (Bi\'sal-ismu dibaca bi\'salismu)',
      defaultPage: 23
    }
  ],
  'Tajwid': [
    {
      group: 'Tajwid Dasar Hal 1 - 8',
      label: 'Hal 1: Hukum Nun Sukun/Tanwin (5 Hukum) & Idh-har Halqi',
      value: 'Tajwid Hal 1: Hukum Nun Sukun/Tanwin (5 Hukum) & Idh-har Halqi',
      defaultPage: 1
    },
    {
      group: 'Tajwid Dasar Hal 1 - 8',
      label: 'Hal 2: Idghom Bighunnah (ي ن م و) & Idghom Bilaghunnah (ل ر)',
      value: 'Tajwid Hal 2: Idghom Bighunnah & Idghom Bilaghunnah',
      defaultPage: 2
    },
    {
      group: 'Tajwid Dasar Hal 1 - 8',
      label: 'Hal 3: Iqlab (ب) & Ikhfa\' Haqiqi (15 Huruf)',
      value: 'Tajwid Hal 3: Iqlab & Ikhfa\' Haqiqi (15 Huruf)',
      defaultPage: 3
    },
    {
      group: 'Tajwid Dasar Hal 1 - 8',
      label: 'Hal 5: Ghunnah (نّ مّ), Hukum Mim Sukun, Idz-har Syafawi & Idghom Mitsli',
      value: 'Tajwid Hal 5: Ghunnah, Hukum Mim Sukun (3 Hukum), Idz-har Syafawi & Idghom Mitsli',
      defaultPage: 5
    },
    {
      group: 'Tajwid Dasar Hal 1 - 8',
      label: 'Hal 6: Ikhfa\' Syafawi, Idghom Mutamatsilain & Idghom Mutajanisain (7 Pasangan)',
      value: 'Tajwid Hal 6: Ikhfa\' Syafawi, Idghom Mutamatsilain & Idghom Mutajanisain',
      defaultPage: 6
    },
    {
      group: 'Tajwid Dasar Hal 1 - 8',
      label: 'Hal 7: Idghom Mutaqooribain (ق+ك, ل+ر) & Hukum Lafadz Allah (Tafkhim/Tarqiq)',
      value: 'Tajwid Hal 7: Idghom Mutaqooribain & Hukum Lafadz Allah (Tafkhim/Tarqiq)',
      defaultPage: 7
    },
    {
      group: 'Tajwid Dasar Hal 1 - 8',
      label: 'Hal 8: Huruf Qolqolah (Sughro & Kubro) & Idz-har Wajib (4 Tempat)',
      value: 'Tajwid Hal 8: Qolqolah (Sughro & Kubro) & Idz-har Wajib (Addunyaa, Bunyaanun, Shinwaanun, Qinwaanun)',
      defaultPage: 8
    },
    {
      group: 'Tajwid Dasar Hal 9 - 11',
      label: 'Hal 9: Hukum Ro\' Tafkhim (Tebal & 7 Huruf Isti\'la\')',
      value: 'Tajwid Hal 9: Hukum Ro\' Tafkhim (Tebal) beserta 7 Huruf Isti\'la\'',
      defaultPage: 9
    },
    {
      group: 'Tajwid Dasar Hal 9 - 11',
      label: 'Hal 10: Hukum Ro\' Tarqiq (Tipis)',
      value: 'Tajwid Hal 10: Hukum Ro\' Tarqiq (Tipis)',
      defaultPage: 10
    },
    {
      group: 'Tajwid Dasar Hal 9 - 11',
      label: 'Hal 11: Hukum Lam Ta\'rif (Idz-har Qomariyah 14 Huruf & Idghom Syamsiyah 14 Huruf)',
      value: 'Tajwid Hal 11: Hukum Lam Ta\'rif (Idz-har Qomariyah & Idghom Syamsiyah)',
      defaultPage: 11
    },
    {
      group: 'Hukum Mad Hal 12 - 19',
      label: 'Hal 12: Huruf Mad, Mad Thobi\'i (2 Harokat), & Mad Wajib Muttashil (4 Harokat)',
      value: 'Tajwid Hal 12: Huruf Mad, Mad Thobi\'i (2 Harokat), & Mad Wajib Muttashil (4 Harokat)',
      defaultPage: 12
    },
    {
      group: 'Hukum Mad Hal 12 - 19',
      label: 'Hal 13: Mad Jaiz Munfashil (2 Alif / 4 Harokat)',
      value: 'Tajwid Hal 13: Mad Jaiz Munfashil (2 Alif / 4 Harokat)',
      defaultPage: 13
    },
    {
      group: 'Hukum Mad Hal 12 - 19',
      label: 'Hal 14: Mad \'Aridl Lissukun (1, 2, atau 3 Alif)',
      value: 'Tajwid Hal 14: Mad \'Aridl Lissukun (1, 2, atau 3 Alif)',
      defaultPage: 14
    },
    {
      group: 'Hukum Mad Hal 12 - 19',
      label: 'Hal 15: Mad \'Iwadl (2 Harokat) & Mad Shilah Qoshiroh (2 Harokat)',
      value: 'Tajwid Hal 15: Mad \'Iwadl & Mad Shilah Qoshiroh (2 Harokat)',
      defaultPage: 15
    },
    {
      group: 'Hukum Mad Hal 12 - 19',
      label: 'Hal 16: Mad Shilah Thowilah (4 Harokat) & Mad Badal (2 Harokat)',
      value: 'Tajwid Hal 16: Mad Shilah Thowilah (4 Harokat) & Mad Badal (2 Harokat)',
      defaultPage: 16
    },
    {
      group: 'Hukum Mad Hal 12 - 19',
      label: 'Hal 17: Mad Tamkin, Mad Lin, Mad Lazim Mutsaqqol Kalimi & Mukhoffaf Kalimi',
      value: 'Tajwid Hal 17: Mad Tamkin, Mad Lin, Mad Lazim Mutsaqqol & Mukhoffaf Kalimi',
      defaultPage: 17
    },
    {
      group: 'Hukum Mad Hal 12 - 19',
      label: 'Hal 18: Mad Lazim Mutsaqqol Harfi & Mad Lazim Mukhoffaf Harfi (6 Harokat)',
      value: 'Tajwid Hal 18: Mad Lazim Mutsaqqol & Mukhoffaf Harfi (6 Harokat)',
      defaultPage: 18
    },
    {
      group: 'Hukum Mad Hal 12 - 19',
      label: 'Hal 19: Mad Farq (6 Harokat - 4 Tempat: Al-An\'am 143-144, Yunus 59, An-Naml 59)',
      value: 'Tajwid Hal 19: Mad Farq (6 Harokat - 4 Tempat di Al-Qur\'an)',
      defaultPage: 19
    }
  ],
  'Munaqosyah': [
    {
      group: 'Sertifikasi Munaqosyah',
      label: 'Uji Tilawah Tartil & Fashahah (Maqra\' Acak)',
      value: 'Uji Tilawah Tartil & Fashahah (Maqra\' Acak)',
      defaultPage: 1
    },
    {
      group: 'Sertifikasi Munaqosyah',
      label: 'Uji Komentar Ghorib Lengkap (Hal 1 - 23)',
      value: 'Uji Komentar Ghorib Lengkap (Hal 1 - 23)',
      defaultPage: 1
    },
    {
      group: 'Sertifikasi Munaqosyah',
      label: 'Uji Komentar Tajwid Dasar Lengkap (Hal 1 - 19)',
      value: 'Uji Komentar Tajwid Dasar Lengkap (Hal 1 - 19)',
      defaultPage: 1
    },
    {
      group: 'Sertifikasi Munaqosyah',
      label: 'Ujian Akhir Munaqosyah Akbar Metode Ummi',
      value: 'Ujian Akhir Munaqosyah Akbar Metode Ummi',
      defaultPage: 1
    }
  ],
  'Tahfizh': [
    {
      group: 'Pembiasaan Tahfizh Tartil Ummi',
      label: 'Ziyadah Hafalan Baru (Sabaq) Berkaidah Tartil Ummi',
      value: 'Ziyadah Hafalan Baru (Sabaq) Berkaidah Tartil Ummi',
      defaultPage: 1
    },
    {
      group: 'Pembiasaan Tahfizh Tartil Ummi',
      label: 'Muraja\'ah Harian Sabqi (Hafalan Terkini)',
      value: 'Muraja\'ah Harian Sabqi (Hafalan Terkini)',
      defaultPage: 1
    },
    {
      group: 'Pembiasaan Tahfizh Tartil Ummi',
      label: 'Muraja\'ah Manzil (Penguatan Keseluruhan Juz)',
      value: 'Muraja\'ah Manzil (Penguatan Keseluruhan Juz)',
      defaultPage: 1
    },
    {
      group: 'Pembiasaan Tahfizh Tartil Ummi',
      label: 'Tasmi\' Sekali Duduk Berkaidah Tartil Ummi',
      value: 'Tasmi\' Sekali Duduk Berkaidah Tartil Ummi',
      defaultPage: 1
    }
  ]
};

