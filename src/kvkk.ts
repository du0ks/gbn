/**
 * GBN Gizlilik ve Kişisel Verileri Koruma Politikası (KVKK Aydınlatma Metni).
 * /kvkk sayfasında gösterilir; başvuru formu ve üye uygulamasındaki KVKK onay kutuları buraya bağlanır.
 * Metin değişikliği için yalnızca bu dosyayı düzenlemek yeterli. Güncellemede `updated` tarihini değiştirin.
 */

export type KvkkBlock = string | { list: string[] } | { table: [string, string][] };

export interface KvkkSection {
  id: string;
  title: string;
  blocks: KvkkBlock[];
}

const EMAIL = 'gbn@inovakademi.com';
const ADDRESS =
  'Cevizli Mahallesi Mustafa Kemal Caddesi Hukukçular Towers A Blok No: 66 A Kat: 18 D.No: 111 Kartal / İstanbul';

export const kvkk = {
  title: 'Gizlilik ve Kişisel Verileri Koruma Politikası',
  short: 'KVKK Aydınlatma Metni',
  updated: '01.12.2026',
  email: EMAIL,
  intro: [
    'Güç Birliği Networking (“GBN”, “biz”, “bize” veya “bizim” olarak anılacaktır), gizliliğinizi yürürlükteki yasalar uyarınca mümkün olan azami ölçüde korumayı taahhüt eder.',
    'GBN olarak 6698 sayılı Kişisel Verilerin Korunması Kanunu (“KVKK” veya “Kanun”) ve ilgili ikincil mevzuat uyarınca kişisel verilerin hukuka uygun bir şekilde işlenmesi, saklanması, imhası ve gizliliği konularına azami önem vermekte ve iş ve işlemlerimizde bu konuları önceliklerimiz arasında kabul etmekteyiz. “Veri Sorumlusu” sıfatıyla; üyelerimizin, üye adaylarımızın, toplantılarımıza katılan misafirlerin, internet sitemiz ve üye uygulamamızın kullanıcılarının ve GBN ile ilişkili diğer gerçek kişilerin kişisel verilerinin Kanun ve bağlı mevzuata uygun olarak işlenmesini ve ilgili kişilerin haklarını etkin şekilde kullanabilmesini önceliklerimiz arasında tutmaktayız. Bu bağlamda KVKK’nın 10. maddesi kapsamındaki aydınlatma yükümlülüğümüzü yerine getirmek ve kişisel verilerin işlenmesi, korunması, imhası ve gizliliği kapsamında aldığımız idari ve teknik tedbirleri bildirmek amacıyla işbu Gizlilik ve Kişisel Verileri Koruma Politikasını sizlere sunmaktayız.',
    'Bu Politikanın diğer bir amacı, https://gbntr.com (“Web Sitesi”) ve GBN üye uygulaması (“Uygulama”) aracılığıyla topladığımız bilgilere ve sunduğumuz hizmetlere (topluca “Hizmetler”) ilişkin uygulamalarımızı açıklamaktır. Hizmetlerimiz ağırlıklı olarak GBN iş ağının, üyelik süreçlerinin ve aylık networking buluşmalarının işleyişini kapsar.',
    'Bu Politika, Web Sitesini yalnızca ziyaret etmeniz (“Ziyaretçi”), üyelik başvurusu yapmanız (“Üye Adayı”) veya GBN üyesi olmanız (“Üye”) fark etmeksizin geçerlidir. Ziyaretçiler, Üye Adayları, Üyeler, misafirler ve bizimle bilgilerini paylaşan üçüncü kişiler bu Politikada “Kullanıcı” veya “siz” olarak anılacaktır.',
    `Bu Politika kapsamındaki hak ve yükümlülükleriniz hakkında sorularınız için bize ${EMAIL} adresinden ulaşabilirsiniz.`,
  ],
  sections: [
    {
      id: 'kabul',
      title: 'I. Politikanın Kabulü',
      blocks: [
        'Hizmetlerimizi kullanarak, başvuru formunu göndererek veya Uygulamaya kayıt olarak, bu Politikanın Hizmetlerimizi kullanımınız için geçerli olacağını kabul edersiniz. Bu Politika; Web Sitesini ziyaret ederken, başvuru formunu doldururken, Uygulamayı kullanırken ve toplantılarımıza katılırken GBN’ye ilettiğiniz tüm kişisel bilgiler için geçerlidir. Bu, e-posta, telefon, WhatsApp ve diğer elektronik iletişim yollarıyla topladığımız bilgileri de kapsar.',
        'GBN, bağlantı verilen üçüncü taraf uygulama, web sitesi ve hizmetlerin gizlilik kural ve uygulamalarından sorumlu değildir.',
      ],
    },
    {
      id: 'vazgecme',
      title: 'II. Vazgeçme ve Tanımlar',
      blocks: [
        `GBN, gizlilik ve kişisel verileri koruma hakkınızı tam olarak destekler. Uygulamadaki hesabınızın ve/veya tarafımızca saklanan kişisel bilgilerinizin tamamının veya bir kısmının silinmesini ${EMAIL} adresinden bizimle iletişime geçerek talep edebilirsiniz. Taleplerin işlenmesinin yaklaşık 10 (on) iş günü süreceğini ve silinmesini talep ettiğiniz bilgilerin geri getirilemeyeceğini lütfen unutmayın.`,
        `Bilgilendirme mesajları (SMS, WhatsApp, e-posta) almak istemiyorsanız ${EMAIL} adresine yazabilirsiniz. Bu durumda da üyeliğiniz ve toplantılarla ilgili zorunlu bildirimleri almaya devam edersiniz.`,
        '“Kişisel Bilgiler”; adınız, telefon numaranız, e-posta adresiniz ve kamuya açık olmayan diğer bilgiler dahil olmak üzere sizi tanımlamaya veya sizinle iletişim kurmaya olanak tanıyan bilgilerdir. “Anonim Bilgiler” ise kendi başına bir kişinin tanımlanmasına izin vermeyen bilgilerdir. Hizmetlerimizi geliştirmek için Anonim Bilgiler toplayabiliriz.',
      ],
    },
    {
      id: 'cocuklar',
      title: 'III. Çocuklarla İlgili Not',
      blocks: [
        'Hizmetlerimiz yalnızca 18 yaşını doldurmuş kişiler içindir. Hizmetler aracılığıyla çocuklar hakkında bilerek kişisel bilgi toplamıyoruz.',
      ],
    },
    {
      id: 'toplanan',
      title: 'IV. Bize Gönderdiğiniz Kişisel Bilgiler',
      blocks: [
        '6698 sayılı KVKK kapsamına yalnızca gerçek kişiler dahildir. Tüzel kişilere ait olup içerisinde gerçek kişi bilgisi bulunmayan veriler bu Politikanın kapsamı dışındadır.',
        'Üyelik başvuru formu aracılığıyla topladığımız bilgiler:',
        { list: ['Adınız ve soyadınız', 'Telefon numaranız', 'E-posta adresiniz', 'Başvurduğunuz kategori (meslek / uzmanlık alanı)', 'Bize iletmeyi tercih ettiğiniz diğer bilgiler'] },
        'Üye uygulaması ve üyelik süreci kapsamında ayrıca işlenebilecek bilgiler:',
        {
          list: [
            'Firma adı, unvan, firma adresi, web sitesi ve tanıtım bilgileri',
            'Doğum tarihi (doğum günü kutlamaları için, isteğe bağlı)',
            'Üyelik başlangıç ve bitiş tarihleri',
            'Üye ziyaretleri, iş yönlendirmeleri, yönlendirilen işlerin tutarları, davet edilen misafirler ve stratejik ziyaret kayıtları',
            'Referans olarak gösterdiğiniz kişilerin ad, unvan ve iletişim bilgileri',
          ],
        },
        'Web Sitesi ve Uygulamanın kullanımı sırasında otomatik olarak işlenebilecek bilgiler:',
        { list: ['IP adresi, cihaz tipi, işletim sistemi ve tarayıcı türü', 'Erişim kayıtları (loglar) ve iletişim verileri', 'Uygulamanın cihazınızda saklanan oturum bilgileri'] },
      ],
    },
    {
      id: 'kategoriler',
      title: 'V. Kişisel Veri Kategorileri',
      blocks: [
        'GBN, KVKK’nın 5. maddesinde belirtilen kişisel veri işleme şartlarından bir veya birkaçına dayalı ve sınırlı olarak, 4. maddedeki genel ilkelere uygun şekilde aşağıdaki kategorilerde kişisel veri işlemektedir. Aşağıdaki kategoriler bilgilendirme amaçlıdır; faaliyetlerimizin gerektirmesi halinde güncellenebilir.',
        {
          table: [
            ['Kimlik bilgisi', 'Ad-soyad, doğum tarihi ve üyelik sözleşmesi kapsamında talep edilmesi halinde T.C. kimlik numarası ve vergi numarası gibi bilgiler.'],
            ['İletişim bilgisi', 'Telefon numarası, adres, e-posta adresi gibi bilgiler.'],
            ['Mesleki ve ticari bilgi', 'Firma adı, unvan, kategori / uzmanlık alanı, firma adresi ve tanıtım bilgileri.'],
            ['Üyelik ve faaliyet bilgisi', 'Üyelik tarihleri, toplantı katılımı, üye ziyaretleri, iş yönlendirmeleri ve tutarları, misafir davetleri, stratejik ziyaretler ile bunlara bağlı puan ve performans kayıtları.'],
            ['İşlem güvenliği bilgisi', 'IP adresi, internet sitesi giriş-çıkış bilgileri, şifre ve parola bilgileri (şifreler geri döndürülemez biçimde saklanır).'],
            ['Görsel / işitsel veri', 'Toplantılarda çekilen fotoğraf ve video kayıtları (yalnızca onay verilmesi halinde yayınlanır).'],
            ['Pazarlama bilgisi', 'Etkinlik, duyuru ve kampanyalara ilişkin bilgilendirme tercihleriniz.'],
            ['Talep / şikâyet bilgisi', 'GBN’ye yöneltilen her türlü talep veya şikâyetin alınması ve değerlendirilmesine ilişkin kişisel veriler.'],
            ['Mali bilgi', 'Üyelik ücretinin faturalandırılması ve tahsili için gerekli fatura ve ödeme bilgileri.'],
            ['Hukuki işlem bilgisi', 'Hukuki alacak ve hakların tespiti, takibi ve kanuni yükümlülüklerin yerine getirilmesi kapsamında işlenen veriler.'],
          ],
        },
      ],
    },
    {
      id: 'amaclar',
      title: 'VI. Kişisel Verileri Toplama ve İşleme Amaçlarımız',
      blocks: [
        'Kişisel bilgilerinizi şu durumlarda doğrudan sizden topluyoruz: Web Sitesindeki başvuru formunu doldurduğunuzda, Uygulamaya kayıt olduğunuzda veya Uygulamada kayıt oluşturduğunuzda, toplantılarımıza katıldığınızda ve bize e-posta, telefon veya WhatsApp üzerinden ulaştığınızda.',
        'Kişisel verilerinizi aşağıdaki amaçlarla işliyoruz:',
        {
          list: [
            'Üyelik başvurunuzu almak, değerlendirmek ve “Kategori Garantisi” kapsamında kategorinizin uygunluğunu kontrol etmek',
            'Sizinle iletişime geçmek ve talep ettiğiniz bilgiyi sağlamak',
            'Üyeler arasında ticari eşleştirme, iş yönlendirmesi ve tanışma süreçlerini yürütmek',
            'İletişim ve firma bilgilerinizi, iş ağının işleyişi gereği grup üyeleriyle paylaşmak',
            'Aylık networking buluşmalarını ve stratejik ziyaretleri organize etmek, katılımı takip etmek',
            'Üyelik hedeflerinin (ziyaret, iş yönlendirmesi, misafir daveti) ve üyelik sürelerinin takibini yapmak, üyelik yenileme ve bitiş bildirimlerini göndermek',
            'Etkinlik, duyuru ve bilgilendirmeleri SMS, WhatsApp ve e-posta yoluyla iletmek',
            'Web Sitesi ve Uygulamanın güvenliğini sağlamak, teknik sorunları tespit etmek ve gidermek',
            'Hizmetlerimizi geliştirmek ve istatistiksel analizler yapmak',
            'Üyelik ücretlerinin faturalandırılması ve yasal yükümlülüklerin yerine getirilmesi',
          ],
        },
        'Kişisel verileri işleme amaçları, politikalarımız ve mevzuattan kaynaklanan yükümlülüklerimiz doğrultusunda güncellenebilecektir. Gerçekleştirilen veri işleme faaliyetinin Kanunda öngörülen şartlardan herhangi birini karşılamaması halinde, ilgili işleme için açık rızanız alınır.',
      ],
    },
    {
      id: 'takip',
      title: 'VII. Çerezler ve Takip Teknolojileri',
      blocks: [
        'Web Sitemizde reklam veya pazarlama amaçlı takip çerezi kullanılmamaktadır. Uygulama, oturumunuzu açık tutmak ve çevrimdışı çalışabilmek için gerekli bilgileri yalnızca kendi cihazınızda saklar. Tarayıcı ayarlarınızdan bu verileri dilediğiniz zaman silebilirsiniz.',
      ],
    },
    {
      id: 'paylasim',
      title: 'VIII. Bilgi Paylaşımı',
      blocks: [
        'GBN bir iş ağıdır. Üye olmanız halinde ad-soyad, firma, kategori, telefon ve e-posta bilgileriniz, ticari eşleştirme amacıyla GBN grup üyeleriyle paylaşılır. Bunun dışında, izniniz olmadan kişisel bilgilerinizi aşağıda açıklanan durumlar dışında üçüncü taraflarla paylaşmayız:',
        {
          list: [
            'Yasal olarak yetkili veya zorunlu olduğumuz durumlarda, yasal süreçlere uymak ya da yetkili makamların taleplerini yanıtlamak için',
            'GBN’nin, üyelerimizin ve diğer kişilerin haklarını korumak, dolandırıcılığı veya hukuka aykırı davranışları önlemek için',
            'Web Sitesi ve Uygulamanın barındırılması, e-posta gönderimi gibi hizmetleri bizim adımıza yürüten hizmet sağlayıcılarla, yalnızca bu hizmetin gerektirdiği ölçüde',
            'Bilgilerin anonim hale getirilerek istatistik amacıyla kullanılması halinde',
            'Kişilerin güvenliğini korumayı gerektiren acil durumlarda',
          ],
        },
      ],
    },
    {
      id: 'koruma',
      title: 'IX. Verilerinizi Nasıl Koruyoruz?',
      blocks: [
        'Kişisel bilgilerinizi kaybolmaya ve yetkisiz erişime, kullanıma, değişikliğe ve ifşaya karşı korumak için gerekli idari ve teknik tedbirleri uyguluyoruz. Bilgiler, erişimi yetkiyle sınırlandırılmış güvenli sunucularda şifreli bağlantı üzerinden saklanır. Başvuru kayıtlarına yalnızca GBN yöneticileri erişebilir.',
        'İnternet üzerinden bilgi aktarımı hiçbir zaman tamamen güvenli değildir. Bilgilerinizi korumak için elimizden geleni yapsak da iletim sırasındaki güvenliği mutlak olarak garanti edemeyiz. Uygulama şifrenizi gizli tutmak ve kullanmadığınız cihazlarda oturumunuzu kapatmak sizin sorumluluğunuzdadır.',
      ],
    },
    {
      id: 'saklama',
      title: 'X. Veri Saklama ve Doğruluk',
      blocks: [
        'Kişisel verilerinizi, bu Politikada belirtilen amaçlar için gerekli olan süre boyunca ve kanunların öngördüğü sürelere uygun olarak saklarız. Olumsuz sonuçlanan üyelik başvurularına ait bilgiler, değerlendirme süreci tamamlandıktan sonra makul bir süre içinde silinir. Amaç ortadan kalktığında veriler silinir, yok edilir veya anonim hale getirilir.',
        'Bilgilerinizin doğru ve güncel olması sizin sorumluluğunuzdadır. Bilgilerinizi Uygulamadaki profilinizden güncelleyebilir veya güncelleme talebinizi bize iletebilirsiniz.',
      ],
    },
    {
      id: 'ucuncu',
      title: 'XI. Üçüncü Taraf Bağlantıları',
      blocks: [
        'Web Sitesi ve Uygulama; sosyal medya hesaplarımız, uygulama mağazaları ve harita servisleri gibi üçüncü taraf hizmetlere bağlantılar içerebilir. Bu hizmetlere sağladığınız bilgiler ilgili tarafın gizlilik politikasına tabidir. GBN bu tür üçüncü tarafların uygulamalarından sorumlu değildir.',
      ],
    },
    {
      id: 'haklar',
      title: 'XII. Kişisel Veri Sahiplerinin Hakları',
      blocks: [
        'KVKK’nın 11. maddesi uyarınca kişisel verileri işlenen herkes GBN’ye başvurarak:',
        {
          list: [
            'Kişisel verilerinin işlenip işlenmediğini öğrenme,',
            'Kişisel verileri işlenmişse buna ilişkin bilgi talep etme,',
            'Kişisel verilerinin işlenme amacını ve bunların amacına uygun kullanılıp kullanılmadığını öğrenme,',
            'Kişisel verilerinin yurt içinde veya yurt dışında aktarıldığı üçüncü kişileri öğrenme,',
            'Kişisel verilerinin eksik veya yanlış işlenmiş olması halinde bunların düzeltilmesini isteme ve bu kapsamda yapılan işlemin kişisel verilerin aktarıldığı üçüncü kişilere bildirilmesini isteme,',
            'Kişisel verilerinin işlenmesini gerektiren sebeplerin ortadan kalkması halinde bunların silinmesini, yok edilmesini veya anonim hale getirilmesini isteme ve bu kapsamda yapılan işlemin kişisel verilerin aktarıldığı üçüncü kişilere bildirilmesini isteme,',
            'İşlenen verilerinin münhasıran otomatik sistemler vasıtasıyla analiz edilmesi suretiyle aleyhine bir sonucun ortaya çıkmasına itiraz etme,',
            'Kişisel verilerinin Kanuna aykırı olarak işlenmesi sebebiyle zarara uğraması halinde zararın giderilmesini talep etme',
          ],
        },
        'haklarına sahiptir.',
        'KVKK’nın 28. maddesi gereğince; kişisel verilerin resmi istatistik ile anonim hâle getirilerek araştırma, planlama ve istatistik amaçlarıyla işlenmesi, yargı makamları veya infaz mercileri tarafından soruşturma, kovuşturma, yargılama veya infaz işlemlerine ilişkin olarak işlenmesi ve Kanunda sayılan diğer hallerde bu hakların ileri sürülmesi mümkün değildir. Suç işlenmesinin önlenmesi veya suç soruşturması için gerekli olması, ilgili kişinin kendisi tarafından alenileştirilmiş verilerin işlenmesi ve Kanunda sayılan diğer hallerde ise zararın giderilmesini talep etme hakkı hariç olmak üzere bu haklar ileri sürülemez.',
      ],
    },
    {
      id: 'basvuru',
      title: 'XIII. Haklarınızı Nasıl Kullanabilirsiniz?',
      blocks: [
        'Haklarınızın kullanımına ilişkin talepleriniz, kimliğinizi tespit edici bilgi ve belgelerle birlikte:',
        {
          list: [
            `Islak imzalı bir dilekçe ile ${ADDRESS} adresine şahsen veya noter kanalıyla (zarfın üzerine “Kişisel Verilerin Korunması Kanunu Kapsamında Bilgi Talebi” yazılarak), veya`,
            `Sistemimizde kayıtlı e-posta adresiniz kullanılarak ${EMAIL} adresine gönderilecek bir e-posta ile (konu kısmına “Kişisel Verilerin Korunması Kanunu Bilgi Talebi” yazılarak)`,
          ],
        },
        'iletilebilir. Başvurudaki talepler, niteliğine göre en geç 30 gün içinde ücretsiz olarak sonuçlandırılır. İşlemin ayrıca bir maliyet gerektirmesi halinde Kişisel Verileri Koruma Kurulu tarafından belirlenen tarifedeki ücret talep edilebilir. Veri sahibi adına üçüncü kişilerin başvurabilmesi için noter kanalıyla düzenlenmiş özel vekâletname bulunmalıdır.',
      ],
    },
    {
      id: 'degisiklik',
      title: 'XIV. Yürürlük ve Değişiklikler',
      blocks: [
        'Yeni özellikler ekledikçe veya yasal mevzuat gerektirdikçe bu Politikayı güncelleyebiliriz. Değişiklikler, başka bir tarih belirtilmedikçe bu sayfada yayınlandığı tarihte yürürlüğe girer ve aşağıdaki son güncelleme tarihi değiştirilir. Politikayı düzenli aralıklarla https://gbntr.com/kvkk/ adresinden kontrol etmenizi öneririz.',
      ],
    },
  ] satisfies KvkkSection[],
};
