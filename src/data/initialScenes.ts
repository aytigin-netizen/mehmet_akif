import type { DocumentaryScene } from "../types/documentary";

export const DOCUMENTARY_META = {
  title: "MEHMET ÂKİF ERSOY",
  subtitle: "Bir Milletin Vicdanı, Bir İstiklâlin Sesi",
  format: "Sinematik Kısa Belgesel",
  totalDurationLabel: "7 dakika 05 saniye",
  totalDurationSec: 425,
};

/**
 * Yeni Birleştirilmiş Kurgu:
 * - ChatGPT konuşma metni PDF'indeki güncel ve akıcı anlatım metni
 * - ChatGPT videosundaki sade başlık kartları (Açılış, 27 Aralık 1936, Kapanış)
 * - Düzeltilmiş tarihî kronoloji (Mısır -> Sahne 6, Taceddin -> Sahne 5)
 * - Her sahne için 4 adet tamamen benzersiz tarihî/sinematik plaka (toplam 28 farklı görsel; video boyunca hiçbir görsel tekrar edilmez)
 * - Sahne 5 İstiklâl Marşı kıtası seslendirme arası
 */
export const UNIFIED_SCENES: DocumentaryScene[] = [
  {
    id: 1,
    code: "Sahne 01",
    title: "Açılış: Bir Milletin Vicdanı",
    startSec: 0,
    endSec: 45,
    timeRange: "00:00–00:45",
    visualDirection:
      "Sade açılış başlık kartı ardından siyah ekrandan Anadolu sırtlarına geçiş, işgal yılları, cephe yürüyüşü ve hisar burcunda dalgalanan Türk bayrağı.",
    narration: `Bir milletin tarihi, yalnızca savaşlarla, zaferlerle ve kayıplarla yazılmaz. Bazen bir insanın kelimeleri, bir toplumun hafızasına dönüşür.

Mehmet Âkif Ersoy, yaşadığı dönemin acılarını, umutlarını ve mücadelelerini şiirine taşıyan böyle bir isimdi.

O, yalnızca İstiklâl Marşı'nın şairi değil; yaşadığı toplumun vicdanına seslenen bir düşünce ve mücadele insanıydı.`,
    screenText: {
      heading: "BİR MİLLETİN VİCDANI,",
      subheading: "BİR İSTİKLÂLİN SESİ",
      position: "center",
      showAtSec: 0,
      durationSec: 7,
    },
    colorGrade: "sepia",
    ambientMode: "wind-horizon",
    filmGrain: 0.4,
    letterbox: true,
    showSubtitles: true,
    fadeFromBlackSec: 2,
    plates: [
      {
        id: "u1-p1",
        src: "/src/assets/images/sahne1_anadolu_bayrak_1796417823459.jpg",
        caption: "Anadolu sırtları ve rüzgârda dalgalanan sancak",
        motion: "slow-zoom-in",
      },
      {
        id: "u1-p2",
        src: "/src/assets/images/sahne1_yikik_sehir_1796662738964.jpg",
        caption: "İşgal yıllarında tarihî Anadolu kenti ve sabah ışığı",
        motion: "pan-right",
        grade: "bw",
      },
      {
        id: "u1-p3",
        src: "/src/assets/images/sahne1_istiklal_cephe_1796662738765.jpg",
        caption: "Cepheye yürüyen askerler ve kağnı yolu",
        motion: "pan-left",
      },
      {
        id: "u1-p4",
        src: "/src/assets/images/sahne1_hisar_sancak_1796662740209.jpg",
        caption: "Hisar burcunda dalgalanan Türk bayrağı",
        motion: "slow-zoom-out",
      },
    ],
    voiceName: "Charon",
    status: "taslak",
  },
  {
    id: 2,
    code: "Sahne 02",
    title: "Bir Ömrün Başlangıcı",
    startSec: 45,
    endSec: 100,
    timeRange: "00:45–01:40",
    visualDirection:
      "1873 Fatih Sarıgüzel sokakları, Arapça-Farsça-Fransızca kitaplar, 1893 Halkalı Baytar Mektebi, Anadolu ve Rumeli yolculukları.",
    narration: `Mehmet Âkif, 1873 yılında İstanbul'un Fatih semtinde, Sarıgüzel'de dünyaya geldi. Babası Mehmet Tahir Efendi, annesi Emine Şerife Hanım'dı. Çocukluk yılları, geleneksel eğitimle modernleşme arayışlarının iç içe geçtiği bir döneme rastladı.

Küçük yaşta öğrenmeye duyduğu ilgi, hayatı boyunca devam etti. Arapça, Farsça ve Fransızca öğrendi.

1893 yılında Halkalı Baytar Mektebi'nden birincilikle mezun oldu. Veteriner hekim olarak Anadolu'nun ve Rumeli'nin farklı bölgelerinde görev yaptı.

Bu yolculuklar, ona yalnızca mesleki deneyim kazandırmadı; halkın gündelik hayatını, yoksulluğunu ve mücadelesini yakından tanıma fırsatı verdi.`,
    colorGrade: "sepia",
    ambientMode: "ney-solitude",
    filmGrain: 0.38,
    letterbox: true,
    showSubtitles: true,
    plates: [
      {
        id: "u2-p1",
        src: "/src/assets/images/sahne2_fatih_istanbul_1796417823233.jpg",
        caption: "1873 Fatih — Sarıgüzel sokakları ve tarihî cami",
        motion: "slow-zoom-in",
      },
      {
        id: "u2-p2",
        src: "/src/assets/images/sahne2_osmanli_mektep_1796662739160.jpg",
        caption: "Arapça, Farsça ve Fransızca eğitim yılları",
        motion: "pan-right",
      },
      {
        id: "u2-p3",
        src: "/src/assets/images/sahne2_halkali_baytar_1796662756718.jpg",
        caption: "1893 — Halkalı Baytar Mektebi",
        motion: "pan-left",
      },
      {
        id: "u2-p4",
        src: "/src/assets/images/sahne2_anadolu_yolculuk_1796418709621.jpg",
        caption: "Anadolu ve Rumeli yollarında halkın gündelik hayatı",
        motion: "slow-zoom-out",
      },
    ],
    voiceName: "Charon",
    status: "taslak",
  },
  {
    id: 3,
    code: "Sahne 03",
    title: "Şair ve Mütefekkir",
    startSec: 100,
    endSec: 165,
    timeRange: "01:40–02:45",
    visualDirection:
      "Safahat sayfaları, İstanbul esnaf ve emekçi sokakları, Babıali basımevi ve gece lambası altında dergi/şiir çalışması.",
    narration: `Mehmet Âkif, şiiri yalnızca güzel söz söylemenin bir yolu olarak görmedi. Onun için şiir, insanı ve toplumu anlamanın; gördüğü haksızlıkları dile getirmenin bir sorumluluğuydu.

İstanbul'un sokaklarında karşılaştığı yoksulluk, emekçilerin hayatı, çocukların geleceği ve toplumdaki çözülme, düşünce dünyasının temel meseleleri arasındaydı. Âkif, insanları uzaktan yargılamak yerine hayatın içine bakıyordu.

Şiirlerinde inancı, ahlakı, çalışmayı ve dayanışmayı birlikte ele aldı. Ona göre bir toplum, yalnızca geçmişiyle övünerek ayakta kalamaz; akla, bilgiye, eğitime ve ortak sorumluluğa ihtiyaç duyar.

Bu yüzden onun dizelerinde hem bir vicdanın itirazı hem de daha adil bir hayat arayışı duyulur. Mehmet Âkif, kelimeleriyle yalnızca kendi zamanını anlatmadı; okurunu da düşünmeye ve sorumluluk almaya çağırdı.`,
    colorGrade: "warm-cinema",
    ambientMode: "ney-solitude",
    filmGrain: 0.3,
    letterbox: true,
    showSubtitles: true,
    plates: [
      {
        id: "u3-p1",
        src: "/src/assets/images/sahne3_safahat_kalem_1796417824221.jpg",
        caption: "Safahat sayfaları, hokka ve kalem",
        motion: "slow-zoom-in",
      },
      {
        id: "u3-p2",
        src: "/src/assets/images/sahne3_istanbul_emekci_1796662758288.jpg",
        caption: "İstanbul sokakları ve emekçilerin gündelik hayatı",
        motion: "pan-right",
      },
      {
        id: "u3-p3",
        src: "/src/assets/images/sahne3_matbaa_basimevi_1796418708904.jpg",
        caption: "Babıali matbaası ve yayın dünyası",
        motion: "pan-left",
      },
      {
        id: "u3-p4",
        src: "/src/assets/images/sahne3_okuma_lambasi_1796662758684.jpg",
        caption: "Gece lambası ışığında fikir dergileri ve dizeler",
        motion: "slow-zoom-out",
      },
    ],
    voiceName: "Charon",
    status: "taslak",
  },
  {
    id: 4,
    code: "Sahne 04",
    title: "Millî Mücadele",
    startSec: 165,
    endSec: 225,
    timeRange: "02:45–03:45",
    visualDirection:
      "I. Dünya Savaşı sonrası Anadolu'ya geçiş, Kastamonu Nasrullah Camii avlusu ve kürsüsü, Birinci Türkiye Büyük Millet Meclisi.",
    narration: `Birinci Dünya Savaşı'nın ardından Anadolu, işgal tehdidiyle karşı karşıya kaldı. Ülkenin geleceğinin belirsizleştiği bu günlerde Mehmet Âkif, kalemini ve sözünü Millî Mücadele'nin hizmetine verdi.

Anadolu'ya giderek halkla buluştu. Kastamonu'da Nasrullah Camii'nde yaptığı konuşmalarla bağımsızlık mücadelesinin önemini anlattı. Daha sonra Birinci Türkiye Büyük Millet Meclisi'nde Burdur milletvekili olarak görev yaptı.

Onun için mücadele, yalnızca cephede verilen bir savaş değildi. Birlik, dayanışma, inanç ve sorumluluk da bu mücadelenin ayrılmaz parçalarıydı. Âkif, milletin kendi geleceğine sahip çıkması gerektiğine inanıyordu.`,
    colorGrade: "bw",
    ambientMode: "strings-elegy",
    filmGrain: 0.48,
    letterbox: true,
    showSubtitles: true,
    plates: [
      {
        id: "u4-p1",
        src: "/src/assets/images/sahne4_anadolu_gecis_1796662759669.jpg",
        caption: "Anadolu'ya geçiş ve Millî Mücadele geçidi",
        motion: "pan-right",
      },
      {
        id: "u4-p2",
        src: "/src/assets/images/sahne4_kastamonu_cami_1796418710315.jpg",
        caption: "Kastamonu Nasrullah Camii avlusu ve halk",
        motion: "slow-zoom-in",
      },
      {
        id: "u4-p3",
        src: "/src/assets/images/sahne4_minber_vaaz_1796662775332.jpg",
        caption: "Cami kürsüsünde bağımsızlık konuşması",
        motion: "pan-left",
      },
      {
        id: "u4-p4",
        src: "/src/assets/images/sahne4_birinci_meclis_1796417825821.jpg",
        caption: "Birinci Türkiye Büyük Millet Meclisi, Ankara",
        motion: "slow-zoom-out",
      },
    ],
    voiceName: "Charon",
    status: "taslak",
  },
  {
    id: 5,
    code: "Sahne 05",
    title: "İstiklâl Marşı",
    startSec: 225,
    endSec: 310,
    timeRange: "03:45–05:10",
    visualDirection:
      "1921 Ankara kışı, Taceddin Dergâhı dışı ve içi, gaz lambası altında el yazması, TBMM kürsüsü ve 12 Mart 1921 kabul günü.",
    narration: `1921 yılına gelindiğinde, bağımsızlık mücadelesi bütün zorluklarıyla sürüyordu. Milletin ortak duygularını ve bağımsızlık iradesini anlatacak bir marşa ihtiyaç vardı.

Maarif Vekâleti tarafından bir şiir yarışması düzenlendi. Mehmet Âkif, para ödülü nedeniyle başlangıçta yarışmaya katılmak istemedi. Ancak dönemin Maarif Vekili Hamdullah Suphi Tanrıöver'in ısrarı üzerine şiirini yazmayı kabul etti.

Ankara'daki Taceddin Dergâhı'nda kaleme aldığı şiir, yalnızca bir yarışma metni değildi. O dizelerde korkuya karşı cesaret, umutsuzluğa karşı inanç, esarete karşı bağımsızlık düşüncesi vardı.

İstiklâl Marşı, 12 Mart 1921'de Türkiye Büyük Millet Meclisi tarafından kabul edildi. Mehmet Âkif, kendisine verilen para ödülünü bağışladı. Marşı da şiirlerini topladığı Safahat'a almadı. Çünkü ona göre bu eser kendisinin değil, milletindi.`,
    poemBreak: `Korkma, sönmez bu şafaklarda yüzen al sancak;
Sönmeden yurdumun üstünde tüten en son ocak.
O benim milletimin yıldızıdır, parlayacak;
O benimdir, o benim milletimindir ancak.`,
    screenText: {
      heading: "12 Mart 1921",
      subheading: "Kahraman Ordumuza Armağan",
      position: "bottom-left",
      showAtSec: 28,
      durationSec: 11,
    },
    colorGrade: "sepia",
    ambientMode: "strings-elegy",
    filmGrain: 0.35,
    letterbox: true,
    showSubtitles: true,
    plates: [
      {
        id: "u5-p1",
        src: "/src/assets/images/sahne5_taceddin_dergahi_1796417826215.jpg",
        caption: "Taceddin Dergâhı, Ankara — 1921 kışı",
        motion: "slow-zoom-in",
      },
      {
        id: "u5-p2",
        src: "/src/assets/images/sahne5_dergah_icmasa_1796662775530.jpg",
        caption: "Gaz lambası ışığında marşın kaleme alındığı oda",
        motion: "pan-right",
      },
      {
        id: "u5-p3",
        src: "/src/assets/images/sahne5_elyazmasi_kursu_1796418710018.jpg",
        caption: "Meclis kürsüsü ve İstiklâl Marşı el yazması",
        motion: "pan-left",
      },
      {
        id: "u5-p4",
        src: "/src/assets/images/sahne5_tbmm_salon_1796662775103.jpg",
        caption: "12 Mart 1921 — Türkiye Büyük Millet Meclisi'nde kabulü",
        motion: "slow-zoom-out",
      },
    ],
    voiceName: "Charon",
    status: "taslak",
  },
  {
    id: 6,
    code: "Sahne 06",
    title: "İnsan Olarak Mehmet Âkif",
    startSec: 310,
    endSec: 365,
    timeRange: "05:10–06:05",
    visualDirection:
      "Mısır Hilvan çalışma odası, Nil kıyısı gurbet yılları, kitaplar ve mektuplar, 1936 İstanbul'a dönüş ve 27 Aralık 1936 anma kartı.",
    narration: `Mehmet Âkif'i anlamak için yalnızca şairliğine bakmak yeterli değildir. O, hayatı boyunca inandığı değerlerle yaşamak isteyen bir insandı.

Yoksulluğu, haksızlığı ve cehaleti eleştirdi. Çalışmayı, dürüstlüğü ve eğitimi önemseyerek topluma örnek olmaya çalıştı. Düşündükleriyle yaptıkları arasında bir bütünlük kurmaya gayret etti.

Hayatının son yıllarını Mısır'da geçirdi. Sağlık sorunları nedeniyle 1936 yılında İstanbul'a döndü. Aynı yıl, 27 Aralık'ta hayatını kaybetti.`,
    screenText: {
      heading: "27 ARALIK 1936",
      subheading: "MEHMET ÂKİF ERSOY — İSTANBUL",
      position: "center",
      showAtSec: 42,
      durationSec: 11,
    },
    colorGrade: "bw",
    ambientMode: "ney-solitude",
    filmGrain: 0.42,
    letterbox: true,
    showSubtitles: true,
    plates: [
      {
        id: "u6-p1",
        src: "/src/assets/images/sahne6_misir_hilvan_1796418711151.jpg",
        caption: "Mısır (Hilvan) yılları ve çalışma odası",
        motion: "slow-zoom-in",
        grade: "sepia",
      },
      {
        id: "u6-p2",
        src: "/src/assets/images/sahne6_hilvan_derslik_1796663858819.jpg",
        caption: "Kahire Üniversitesi dersliği ve Hilvan'da hocalık yılları",
        motion: "pan-right",
        grade: "sepia",
      },
      {
        id: "u6-p3",
        src: "/src/assets/images/sahne6_misir_kutuphane_1796662790936.jpg",
        caption: "Eserleri, mektupları ve düşünce mirası",
        motion: "pan-left",
        grade: "bw",
      },
      {
        id: "u6-p4",
        src: "/src/assets/images/sahne6_istanbul_vapur_1796662791571.jpg",
        caption: "1936 — İstanbul'a dönüş ve 27 Aralık vedası",
        motion: "slow-zoom-out",
        grade: "bw",
      },
    ],
    voiceName: "Charon",
    status: "taslak",
  },
  {
    id: 7,
    code: "Sahne 07",
    title: "Final: Bir Milletin Hafızası",
    startSec: 365,
    endSec: 425,
    timeRange: "06:05–07:05",
    visualDirection:
      "Günümüz Türkiye'sinden okul bahçesi, kütüphanede öğrenciler, anma töreni sahnesi, gökyüzünde Türk bayrağı ve kapanış başlık kartı.",
    narration: `Mehmet Âkif Ersoy, ardında yalnızca şiirler bırakmadı. Bir milletin bağımsızlık iradesini, ortak hafızasını ve vicdanını anlatan güçlü bir miras bıraktı.

Bugün onu anmak, yalnızca geçmişi hatırlamak değildir. Onun önem verdiği dürüstlüğü, çalışmayı, bilgiyi, adaleti ve sorumluluğu yeniden düşünmektir.

Çünkü bazı insanlar yaşadıkları dönemle sınırlı kalmaz. Söyledikleri, aradan yıllar geçse de yeni kuşaklara seslenmeye devam eder. Mehmet Âkif de böyle bir isimdir.`,
    screenText: {
      heading: "MEHMET ÂKİF ERSOY",
      subheading: "SÖZÜ, MİLLETİN HAFIZASINDA YAŞIYOR",
      footer: "1873 – 1936 · Saygı ve minnetle anıyoruz.",
      position: "center",
      showAtSec: 42,
      durationSec: 17,
    },
    colorGrade: "warm-cinema",
    ambientMode: "strings-elegy",
    filmGrain: 0.22,
    letterbox: true,
    showSubtitles: true,
    plates: [
      {
        id: "u7-p1",
        src: "/src/assets/images/sahne7_okul_genclik_1796418711543.jpg",
        caption: "Günümüz Türkiye'sinde okul bahçesi ve gençlik",
        motion: "slow-zoom-in",
        grade: "natural",
      },
      {
        id: "u7-p2",
        src: "/src/assets/images/sahne7_donem_ogrenciler_1796663860662.jpg",
        caption: "Dönemin gençliği ve yaşayan edebiyat mirası",
        motion: "pan-right",
        grade: "warm-cinema",
      },
      {
        id: "u7-p3",
        src: "/src/assets/images/sahne7_anma_salonu_1796662792340.jpg",
        caption: "Anma kürsüsü ve yaşayan hatıra",
        motion: "pan-left",
        grade: "warm-cinema",
      },
      {
        id: "u7-p4",
        src: "/src/assets/images/sahne7_istiklal_ufuk_1796417825738.jpg",
        caption: "Anadolu semalarında dalgalanan ay-yıldız",
        motion: "slow-zoom-out",
        grade: "warm-cinema",
      },
    ],
    voiceName: "Charon",
    status: "taslak",
  },
];

/**
 * İlk Ana Senaryo (7 dakika 25 saniye — tüm görseller benzersiz)
 */
export const INITIAL_SCENES: DocumentaryScene[] = [
  {
    id: 1,
    code: "Sahne 01",
    title: "Bir Milletin Sesi",
    startSec: 0,
    endSec: 40,
    timeRange: "00:00–00:40",
    visualDirection:
      "Siyah ekran. Uzaklardan gelen rüzgâr sesi. Yavaşça eski bir Anadolu manzarası belirir. İşgal yıllarına ait fotoğraflar, yıkılmış şehirler, cephedeki askerler ve dalgalanan Türk bayrağı.",
    narration: `Her milletin tarihinde, yalnızca yaşadığı döneme değil, gelecek kuşakların hafızasına da seslenen insanlar vardır.

Onlar, kelimeleriyle bir milletin acısını anlatır, umudunu diri tutar ve geleceğine ışık olurlar.

Mehmet Âkif Ersoy, işte böyle bir insandı.

O, yalnızca bir şair değildi. Bir milletin bağımsızlık arzusunu, inancını, onurunu ve hür yaşama kararlılığını dizelere dönüştüren bir vicdandı.

Onun hikâyesi, bir insanın hayatından çok daha fazlasıdır. Bir milletin yeniden ayağa kalkma hikâyesidir.`,
    screenText: {
      heading: "MEHMET ÂKİF ERSOY",
      subheading: "Bir Milletin Vicdanı, Bir İstiklâlin Sesi",
      position: "center",
      showAtSec: 26,
      durationSec: 12,
    },
    colorGrade: "sepia",
    ambientMode: "wind-horizon",
    filmGrain: 0.45,
    letterbox: true,
    showSubtitles: true,
    fadeFromBlackSec: 4,
    plates: [
      {
        id: "s1-p1",
        src: "/src/assets/images/sahne1_anadolu_bayrak_1796417823459.jpg",
        caption: "Siyahtan beliren Anadolu sırtları ve rüzgâr",
        motion: "slow-zoom-in",
      },
      {
        id: "s1-p2",
        src: "/src/assets/images/sahne1_yikik_sehir_1796662738964.jpg",
        caption: "İşgal yılları ve direnen Anadolu kenti",
        motion: "pan-right",
        grade: "bw",
      },
      {
        id: "s1-p3",
        src: "/src/assets/images/sahne1_istiklal_cephe_1796662738765.jpg",
        caption: "Cepheye yürüyen askerler ve kağnı",
        motion: "pan-left",
      },
      {
        id: "s1-p4",
        src: "/src/assets/images/sahne1_hisar_sancak_1796662740209.jpg",
        caption: "Hisar burcunda dalgalanan sancak",
        motion: "slow-zoom-out",
      },
    ],
    voiceName: "Charon",
    status: "taslak",
  },
  {
    id: 2,
    code: "Sahne 02",
    title: "Bir Ömrün Başlangıcı",
    startSec: 40,
    endSec: 95,
    timeRange: "00:40–01:35",
    visualDirection:
      "19. yüzyıl İstanbul'u. Fatih sokakları, tarihî camiler, eski okul görüntüleri. Genç Mehmet Âkif'i temsil eden, döneme uygun bir canlandırma.",
    narration: `1873 yılında İstanbul'un Fatih semtinde dünyaya geldi Mehmet Âkif Ersoy.

Babası Mehmet Tahir Efendi, annesi Emine Şerife Hanım'dı.

Çocukluk yıllarından itibaren güçlü bir eğitim ortamında yetişti. Arapça, Farsça ve Fransızca öğrendi. Edebiyata, şiire ve düşünceye ilgi duydu.

Ancak onun hayatı yalnızca kitapların arasında geçmedi.

1893 yılında Halkalı Baytar Mektebi'nden mezun oldu. Veteriner hekim olarak Anadolu'nun ve Rumeli'nin farklı bölgelerinde görev yaptı.

Bu yolculuklar ona yalnızca coğrafyayı değil, insanı da öğretti.

Köylünün yoksulluğunu, toplumun sorunlarını, insanların umutlarını ve çaresizliklerini yakından gördü.

Âkif'in şiirinde insanın, toplumun ve hayatın bu kadar güçlü yer tutmasının nedenlerinden biri de buydu.`,
    colorGrade: "sepia",
    ambientMode: "ney-solitude",
    filmGrain: 0.4,
    letterbox: true,
    showSubtitles: true,
    plates: [
      {
        id: "s2-p1",
        src: "/src/assets/images/sahne2_fatih_istanbul_1796417823233.jpg",
        caption: "19. yüzyıl İstanbul — Fatih sokakları",
        motion: "slow-zoom-in",
      },
      {
        id: "s2-p2",
        src: "/src/assets/images/sahne2_osmanli_mektep_1796662739160.jpg",
        caption: "Arapça, Farsça ve Fransızca eğitim yılları",
        motion: "pan-right",
      },
      {
        id: "s2-p3",
        src: "/src/assets/images/sahne2_halkali_baytar_1796662756718.jpg",
        caption: "1893 — Halkalı Baytar Mektebi",
        motion: "pan-left",
      },
      {
        id: "s2-p4",
        src: "/src/assets/images/sahne2_anadolu_yolculuk_1796418709621.jpg",
        caption: "Anadolu ve Rumeli yollarında görev yılları",
        motion: "slow-zoom-out",
      },
    ],
    voiceName: "Charon",
    status: "taslak",
  },
  {
    id: 3,
    code: "Sahne 03",
    title: "Şair ve Mütefekkir",
    startSec: 95,
    endSec: 160,
    timeRange: "01:35–02:40",
    visualDirection:
      "Eski kitap sayfaları, kalem ve mürekkep, Safahat'ın sayfaları, dönemin İstanbul sokakları. Âkif'in yazı yazmasını temsil eden detay çekimleri.",
    narration: `Mehmet Âkif, şiiri yalnızca güzel söz söyleme sanatı olarak görmedi.

Ona göre şiir, insanı ve toplumu anlatmalı; haksızlığa karşı durmalı, ahlakı ve sorumluluğu hatırlatmalıydı.

1908 yılında yayımlanmaya başlayan Sırâtımüstakim dergisinin yazarları arasında yer aldı. Daha sonra Sebîlürreşâd adıyla sürdürülen bu yayın aracılığıyla düşüncelerini toplumla paylaştı.

Şiirlerini Safahat adlı eserinde topladı.

Safahat'ta yoksulluk, cehalet, tembellik, toplumsal çözülme, eğitim, ahlak ve medeniyet gibi konuları işledi.

Âkif, toplumun sorunlarını yalnızca eleştirmekle yetinmedi. Çözümün çalışmakta, eğitimde, ahlakta ve sorumluluk bilincinde olduğunu savundu.

Onun düşünce dünyasında insan, yalnızca kendisinden değil, yaşadığı toplumdan da sorumluydu.

Çünkü Âkif için gerçek aydın olmak, yaşadığı toplumun acılarına kayıtsız kalmamaktı.`,
    colorGrade: "warm-cinema",
    ambientMode: "ney-solitude",
    filmGrain: 0.32,
    letterbox: true,
    showSubtitles: true,
    plates: [
      {
        id: "s3-p1",
        src: "/src/assets/images/sahne3_safahat_kalem_1796417824221.jpg",
        caption: "Safahat sayfaları, hokka ve kalem",
        motion: "slow-zoom-in",
      },
      {
        id: "s3-p2",
        src: "/src/assets/images/sahne3_istanbul_emekci_1796662758288.jpg",
        caption: "Dönemin İstanbul sokakları ve toplum vicdanı",
        motion: "pan-right",
      },
      {
        id: "s3-p3",
        src: "/src/assets/images/sahne3_matbaa_basimevi_1796418708904.jpg",
        caption: "1908 Sırâtımüstakim ve Sebîlürreşâd basımevi",
        motion: "pan-left",
      },
      {
        id: "s3-p4",
        src: "/src/assets/images/sahne3_okuma_lambasi_1796662758684.jpg",
        caption: "Gece lambası ışığında fikir dergileri ve el yazması",
        motion: "slow-zoom-out",
      },
    ],
    voiceName: "Charon",
    status: "taslak",
  },
  {
    id: 4,
    code: "Sahne 04",
    title: "Millî Mücadele: Bir Milletin Dirilişi",
    startSec: 160,
    endSec: 235,
    timeRange: "02:40–03:55",
    visualDirection:
      "1919–1921 yılları. İşgal altındaki İstanbul, Anadolu yolları, Millî Mücadele fotoğrafları, Balıkesir Zağnos Paşa Camii, Kastamonu Nasrullah Camii ve Birinci Türkiye Büyük Millet Meclisi.",
    narration: `Birinci Dünya Savaşı'nın ardından Anadolu işgal tehdidi altındaydı.

Bir millet, varlığını ve bağımsızlığını korumak için büyük bir mücadeleye hazırlanıyordu.

Mehmet Âkif, bu mücadelenin dışında kalmadı.

İstanbul'dan Anadolu'ya geçti. Balıkesir'de, Kastamonu'da ve farklı şehirlerde yaptığı konuşmalarla halkı Millî Mücadele'ye destek vermeye çağırdı.

1920 yılında Burdur milletvekili olarak Birinci Türkiye Büyük Millet Meclisi'nde görev aldı.

O, bağımsızlığın yalnızca cephede kazanılmayacağını biliyordu. Milletin inancı, dayanışması, cesareti ve ortak iradesi de bu mücadelenin ayrılmaz parçalarıydı.

Anadolu'nun dört bir yanında süren mücadele, artık yalnızca bir toprak savunması değil, bir milletin var olma mücadelesiydi.

İşte İstiklâl Marşı, böyle bir tarihsel atmosferde doğacaktı.`,
    colorGrade: "bw",
    ambientMode: "strings-elegy",
    filmGrain: 0.5,
    letterbox: true,
    showSubtitles: true,
    plates: [
      {
        id: "s4-p1",
        src: "/src/assets/images/sahne4_anadolu_gecis_1796662759669.jpg",
        caption: "İstanbul'dan Anadolu'ya Millî Mücadele yolları",
        motion: "pan-right",
      },
      {
        id: "s4-p2",
        src: "/src/assets/images/sahne4_kastamonu_cami_1796418710315.jpg",
        caption: "Balıkesir Zağnos Paşa ve Kastamonu Nasrullah Camii avlusu",
        motion: "slow-zoom-in",
      },
      {
        id: "s4-p3",
        src: "/src/assets/images/sahne4_minber_vaaz_1796662775332.jpg",
        caption: "Cami kürsüsünde birlik ve direniş çağrısı",
        motion: "pan-left",
      },
      {
        id: "s4-p4",
        src: "/src/assets/images/sahne4_birinci_meclis_1796417825821.jpg",
        caption: "1920 — Birinci Türkiye Büyük Millet Meclisi, Ankara",
        motion: "slow-zoom-out",
      },
    ],
    voiceName: "Charon",
    status: "taslak",
  },
  {
    id: 5,
    code: "Sahne 05",
    title: "İstiklâl Marşı: Bir Milletin Yemini",
    startSec: 235,
    endSec: 325,
    timeRange: "03:55–05:25",
    visualDirection:
      "Ankara'nın eski görüntüleri. Taceddin Dergâhı. Mürekkep, kâğıt ve yazı yazan bir el. İstiklâl Marşı'nın el yazması. Birinci Meclis'in tarihî fotoğrafları.",
    narration: `1920 yılında millî marşın yazılması için bir yarışma açıldı.

Yarışmaya yüzlerce şiir gönderildi. Ancak Mehmet Âkif, para ödülü bulunduğu için başlangıçta yarışmaya katılmak istemedi.

Dönemin Maarif Vekili Hamdullah Suphi Bey'in ve yakın dostlarının ısrarı üzerine bu kararından vazgeçti.

Ankara'daki Taceddin Dergâhı'nda, 1921 yılının Şubat ayında İstiklâl Marşı'nı kaleme aldı.

Şiir, 17 Şubat 1921'de yayımlandı.

12 Mart 1921 günü Türkiye Büyük Millet Meclisi'nde yapılan görüşmelerin ardından millî marş olarak kabul edildi.

Bu şiir, yalnızca bir zafer beklentisini değil, bağımsızlıktan asla vazgeçmeyecek bir milletin kararlılığını anlatıyordu.

Âkif, bu eseri Türk milletine ve kahraman ordusuna armağan etti.

Kendisine verilen ödülü de kişisel çıkarı için kullanmadı; bağışladı.

İstiklâl Marşı, artık yalnızca bir şairin eseri değil, bir milletin ortak hafızasıydı.

Her dizesinde bağımsızlık, cesaret, inanç, fedakârlık ve hürriyet vardı.`,
    poemBreak: `Korkma, sönmez bu şafaklarda yüzen al sancak;
Sönmeden yurdumun üstünde tüten en son ocak.
O benim milletimin yıldızıdır, parlayacak;
O benimdir, o benim milletimindir ancak.`,
    screenText: {
      heading: "12 Mart 1921",
      subheading: "Kahraman Ordumuza Armağan",
      position: "bottom-left",
      showAtSec: 34,
      durationSec: 12,
    },
    colorGrade: "sepia",
    ambientMode: "strings-elegy",
    filmGrain: 0.36,
    letterbox: true,
    showSubtitles: true,
    plates: [
      {
        id: "s5-p1",
        src: "/src/assets/images/sahne5_taceddin_dergahi_1796417826215.jpg",
        caption: "Taceddin Dergâhı, Ankara — Şubat 1921",
        motion: "slow-zoom-in",
      },
      {
        id: "s5-p2",
        src: "/src/assets/images/sahne5_dergah_icmasa_1796662775530.jpg",
        caption: "Dergâh odasında gaz lambası ışığında yazılan dizeler",
        motion: "pan-right",
      },
      {
        id: "s5-p3",
        src: "/src/assets/images/sahne5_elyazmasi_kursu_1796418710018.jpg",
        caption: "Meclis kürsüsü ve İstiklâl Marşı el yazması",
        motion: "pan-left",
      },
      {
        id: "s5-p4",
        src: "/src/assets/images/sahne5_tbmm_salon_1796662775103.jpg",
        caption: "12 Mart 1921 — Türkiye Büyük Millet Meclisi kabul günü",
        motion: "slow-zoom-out",
      },
    ],
    voiceName: "Charon",
    status: "taslak",
  },
  {
    id: 6,
    code: "Sahne 06",
    title: "Bir Şairden Daha Fazlası",
    startSec: 325,
    endSec: 380,
    timeRange: "05:25–06:20",
    visualDirection:
      "Mehmet Âkif'in farklı yaşlardaki fotoğrafları. Eski bir çalışma masası, kitaplar, İstanbul ve Mısır görüntüleri.",
    narration: `Mehmet Âkif'in hayatı, İstiklâl Marşı'nın kabul edilmesiyle sona eren bir hikâye değildi.

Cumhuriyet'in ilk yıllarından sonra uzun süre Mısır'da yaşadı. Türkçe dersleri verdi, çalışmalarını sürdürdü.

Ancak vatan hasreti ve sağlık sorunları hayatının son dönemine damgasını vurdu.

1936 yılında İstanbul'a döndü.

27 Aralık 1936'da hayata gözlerini yumdu.

Geride yalnızca şiirler ve kitaplar bırakmadı.

Bir duruş, bir ahlak anlayışı ve yaşadığı toplum karşısında sorumluluk duyan aydın örneği bıraktı.

Onun hayatında söz ile davranış, düşünce ile eylem birbirinden ayrı değildi.`,
    colorGrade: "bw",
    ambientMode: "ney-solitude",
    filmGrain: 0.42,
    letterbox: true,
    showSubtitles: true,
    plates: [
      {
        id: "s6-p1",
        src: "/src/assets/images/sahne6_misir_hilvan_1796418711151.jpg",
        caption: "Mısır (Hilvan) yılları ve çalışma odası",
        motion: "slow-zoom-in",
        grade: "sepia",
      },
      {
        id: "s6-p2",
        src: "/src/assets/images/sahne6_hilvan_derslik_1796663858819.jpg",
        caption: "Kahire Üniversitesi dersliği ve Hilvan'da hocalık yılları",
        motion: "pan-right",
        grade: "sepia",
      },
      {
        id: "s6-p3",
        src: "/src/assets/images/sahne6_misir_kutuphane_1796662790936.jpg",
        caption: "Eserleri, mektupları ve düşünce dünyası",
        motion: "pan-left",
        grade: "bw",
      },
      {
        id: "s6-p4",
        src: "/src/assets/images/sahne6_istanbul_vapur_1796662791571.jpg",
        caption: "1936 — İstanbul'a dönüş ve 27 Aralık 1936 vedası",
        motion: "slow-zoom-out",
        grade: "bw",
      },
    ],
    voiceName: "Charon",
    status: "taslak",
  },
  {
    id: 7,
    code: "Sahne 07",
    title: "Bir Milletin Hafızasında",
    startSec: 380,
    endSec: 445,
    timeRange: "06:20–07:25",
    visualDirection:
      "Günümüz Türkiye'sinden okul, öğrenciler, İstiklâl Marşı'nı okuyan gençler, Türk bayrağı ve Mehmet Âkif'in portresi. Son planda bayrak gökyüzünde dalgalanır.",
    narration: `Bugün Mehmet Âkif Ersoy'u anarken yalnızca geçmişe bakmıyoruz.

Onun bize bıraktığı değerleri yeniden düşünüyoruz.

Çalışmayı, dürüstlüğü, inancı, özgürlüğü, vatan sevgisini ve toplumsal sorumluluğu...

Bir milletin bağımsızlığı yalnızca tarih kitaplarında yazan bir olay değildir. Her kuşağın anlaması ve koruması gereken ortak bir değerdir.

Mehmet Âkif, bize bağımsızlığın ne kadar büyük bedellerle kazanıldığını hatırlatıyor.

Ve bugün, onun dizeleri hâlâ aynı soruyu soruyor:

Bir millet, özgürlüğüne ne kadar sahip çıkabilir?

Mehmet Âkif Ersoy'u saygı, minnet ve rahmetle anıyoruz.

Çünkü bazı insanlar hayata veda eder; fakat fikirleri, eserleri ve sesleri yaşamaya devam eder.

Mehmet Âkif'in sesi, bu milletin hafızasında yaşamaya devam ediyor.`,
    screenText: {
      heading: "MEHMET ÂKİF ERSOY",
      subheading: "1873 – 1936 · BİR MİLLETİN VİCDANI, BİR İSTİKLÂLİN SESİ.",
      footer: "Saygı ve minnetle anıyoruz.",
      position: "center",
      showAtSec: 46,
      durationSec: 19,
    },
    colorGrade: "warm-cinema",
    ambientMode: "strings-elegy",
    filmGrain: 0.22,
    letterbox: true,
    showSubtitles: true,
    plates: [
      {
        id: "s7-p1",
        src: "/src/assets/images/sahne7_okul_genclik_1796418711543.jpg",
        caption: "Günümüz Türkiye'sinde okul bahçesi ve gençlik",
        motion: "slow-zoom-in",
        grade: "natural",
      },
      {
        id: "s7-p2",
        src: "/src/assets/images/sahne7_donem_ogrenciler_1796663860662.jpg",
        caption: "Dönemin gençliği ve yaşayan edebiyat mirası",
        motion: "pan-right",
        grade: "warm-cinema",
      },
      {
        id: "s7-p3",
        src: "/src/assets/images/sahne7_anma_salonu_1796662792340.jpg",
        caption: "Anma kürsüsü ve saygı duruşu",
        motion: "pan-left",
        grade: "warm-cinema",
      },
      {
        id: "s7-p4",
        src: "/src/assets/images/sahne7_istiklal_ufuk_1796417825738.jpg",
        caption: "Gökyüzünde dalgalanan ay-yıldız (kapanış)",
        motion: "slow-zoom-out",
        grade: "warm-cinema",
      },
    ],
    voiceName: "Charon",
    status: "taslak",
  },
];
