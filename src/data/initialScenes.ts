import type { DocumentaryScene } from "../types/documentary";

export const DOCUMENTARY_META = {
  title: "MEHMET ÂKİF ERSOY",
  subtitle: "Bir Milletin Vicdanı, Bir İstiklâlin Sesi",
  format: "Sinematik Kısa Belgesel",
  totalDurationLabel: "7 dakika 25 saniye",
  totalDurationSec: 445,
};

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
        src: "/src/assets/images/sahne1_anadolu_bayrak_1796417823459.jpg",
        caption: "Hisar burcunda dalgalanan sancak (yakın plan)",
        motion: "pan-left",
        focal: { zoom: 1.55, x: 0.78, y: 0.34 },
        grade: "bw",
      },
      {
        id: "s1-p3",
        src: "/src/assets/images/sahne4_kastamonu_cami_1796418710315.jpg",
        caption: "Milletin birliği ve direniş ruhu",
        motion: "slow-zoom-out",
        focal: { zoom: 1.35, x: 0.55, y: 0.62 },
        grade: "bw",
      },
      {
        id: "s1-p4",
        src: "/src/assets/images/sahne7_istiklal_ufuk_1796417825738.jpg",
        caption: "Ufukta dalgalanan Türk bayrağı",
        motion: "pan-right",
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
        src: "/src/assets/images/sahne2_fatih_istanbul_1796417823233.jpg",
        caption: "Tarihî Fatih camileri ve sabah sisi (yakın plan)",
        motion: "pan-right",
        focal: { zoom: 1.55, x: 0.45, y: 0.52 },
      },
      {
        id: "s2-p3",
        src: "/src/assets/images/sahne3_safahat_kalem_1796417824221.jpg",
        caption: "Arapça, Farsça ve Fransızca eğitim yılları",
        motion: "pan-left",
        focal: { zoom: 1.45, x: 0.76, y: 0.36 },
      },
      {
        id: "s2-p4",
        src: "/src/assets/images/sahne2_anadolu_yolculuk_1796418709621.jpg",
        caption: "Halkalı Baytar Mektebi sonrası Anadolu ve Rumeli yolları",
        motion: "slow-zoom-in",
      },
      {
        id: "s2-p5",
        src: "/src/assets/images/sahne2_anadolu_yolculuk_1796418709621.jpg",
        caption: "Köy yolları ve Anadolu insanı ile yüz yüze (yakın plan)",
        motion: "slow-zoom-out",
        focal: { zoom: 1.55, x: 0.56, y: 0.62 },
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
        src: "/src/assets/images/sahne3_safahat_kalem_1796417824221.jpg",
        caption: "Mürekkep, gözlük ve el yazısı detay çekimi",
        motion: "pan-right",
        focal: { zoom: 1.65, x: 0.54, y: 0.64 },
      },
      {
        id: "s3-p3",
        src: "/src/assets/images/sahne3_matbaa_basimevi_1796418708904.jpg",
        caption: "1908 Sırâtımüstakim ve Sebîlürreşâd basımevi",
        motion: "slow-zoom-in",
      },
      {
        id: "s3-p4",
        src: "/src/assets/images/sahne3_matbaa_basimevi_1796418708904.jpg",
        caption: "Harf dizgisi ve basılan fikir dergileri (yakın plan)",
        motion: "pan-left",
        focal: { zoom: 1.55, x: 0.28, y: 0.62 },
      },
      {
        id: "s3-p5",
        src: "/src/assets/images/sahne2_fatih_istanbul_1796417823233.jpg",
        caption: "Dönemin İstanbul sokakları ve toplum vicdanı",
        motion: "slow-zoom-out",
        grade: "warm-cinema",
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
        src: "/src/assets/images/sahne1_anadolu_bayrak_1796417823459.jpg",
        caption: "İstanbul'dan Anadolu'ya Millî Mücadele yolları",
        motion: "pan-right",
        focal: { zoom: 1.45, x: 0.25, y: 0.65 },
        grade: "bw",
      },
      {
        id: "s4-p2",
        src: "/src/assets/images/sahne4_kastamonu_cami_1796418710315.jpg",
        caption: "Balıkesir Zağnos Paşa ve Kastamonu Nasrullah Camii avlusu",
        motion: "slow-zoom-in",
      },
      {
        id: "s4-p3",
        src: "/src/assets/images/sahne4_kastamonu_cami_1796418710315.jpg",
        caption: "Halkın Millî Mücadele etrafında kenetlenmesi (yakın plan)",
        motion: "pan-left",
        focal: { zoom: 1.65, x: 0.52, y: 0.62 },
      },
      {
        id: "s4-p4",
        src: "/src/assets/images/sahne4_birinci_meclis_1796417825821.jpg",
        caption: "1920 — Birinci Türkiye Büyük Millet Meclisi, Ankara",
        motion: "slow-zoom-in",
      },
      {
        id: "s4-p5",
        src: "/src/assets/images/sahne4_birinci_meclis_1796417825821.jpg",
        caption: "Meclis binası ve göndere çekilen bayrak (yakın plan)",
        motion: "slow-zoom-out",
        focal: { zoom: 1.48, x: 0.66, y: 0.36 },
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
        src: "/src/assets/images/sahne5_taceddin_dergahi_1796417826215.jpg",
        caption: "Kış gecesinde ışık yanan oda penceresi (yakın plan)",
        motion: "pan-left",
        focal: { zoom: 1.72, x: 0.59, y: 0.44 },
      },
      {
        id: "s5-p3",
        src: "/src/assets/images/sahne3_safahat_kalem_1796417824221.jpg",
        caption: "Gaz lambası ışığında kâğıt ve kalem",
        motion: "pan-right",
        focal: { zoom: 1.45, x: 0.42, y: 0.52 },
      },
      {
        id: "s5-p4",
        src: "/src/assets/images/sahne5_elyazmasi_kursu_1796418710018.jpg",
        caption: "Meclis kürsüsü ve İstiklâl Marşı el yazması",
        motion: "slow-zoom-in",
      },
      {
        id: "s5-p5",
        src: "/src/assets/images/sahne5_elyazmasi_kursu_1796418710018.jpg",
        caption: "El yazması dizeler (yakın plan)",
        motion: "slow-zoom-out",
        focal: { zoom: 1.62, x: 0.54, y: 0.48 },
      },
      {
        id: "s5-p6",
        src: "/src/assets/images/sahne4_birinci_meclis_1796417825821.jpg",
        caption: "12 Mart 1921 — Türkiye Büyük Millet Meclisi kabul günü",
        motion: "slow-zoom-out",
        grade: "sepia",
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
        src: "/src/assets/images/sahne6_misir_hilvan_1796418711151.jpg",
        caption: "Eski çalışma masası ve kitaplar (yakın plan)",
        motion: "pan-right",
        focal: { zoom: 1.6, x: 0.2, y: 0.65 },
        grade: "bw",
      },
      {
        id: "s6-p3",
        src: "/src/assets/images/sahne6_misir_hilvan_1796418711151.jpg",
        caption: "Gurbette vatan hasreti ve ufka bakış",
        motion: "slow-zoom-out",
        focal: { zoom: 1.55, x: 0.68, y: 0.45 },
        grade: "sepia",
      },
      {
        id: "s6-p4",
        src: "/src/assets/images/sahne2_fatih_istanbul_1796417823233.jpg",
        caption: "1936 — İstanbul'a dönüş ve 27 Aralık 1936 vedası",
        motion: "slow-zoom-in",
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
        src: "/src/assets/images/sahne7_okul_genclik_1796418711543.jpg",
        caption: "İstiklâl Marşı ve bayrak töreni (yakın plan)",
        motion: "pan-left",
        focal: { zoom: 1.55, x: 0.48, y: 0.55 },
        grade: "natural",
      },
      {
        id: "s7-p3",
        src: "/src/assets/images/sahne5_taceddin_dergahi_1796417826215.jpg",
        caption: "Kuşaktan kuşağa aktarılan tarihî miras",
        motion: "slow-zoom-out",
        grade: "warm-cinema",
      },
      {
        id: "s7-p4",
        src: "/src/assets/images/sahne7_istiklal_ufuk_1796417825738.jpg",
        caption: "Anadolu semalarında Türk bayrağı",
        motion: "slow-zoom-in",
        grade: "warm-cinema",
      },
      {
        id: "s7-p5",
        src: "/src/assets/images/sahne7_istiklal_ufuk_1796417825738.jpg",
        caption: "Gökyüzünde dalgalanan ay-yıldız (kapanış)",
        motion: "pan-right",
        focal: { zoom: 1.5, x: 0.35, y: 0.32 },
        grade: "warm-cinema",
      },
    ],
    voiceName: "Charon",
    status: "taslak",
  },
];
