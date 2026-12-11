# FOLIO — Kişisel Dijital Kitaplığın

FOLIO, okuma alışkanlığını takip etmek ve kitaplarını kişisel bir 3D kitaplıkta düzenlemek için hazırlanmış bağımsız bir web uygulamasıdır.

## Özellikler
- Etkileşimli 3D kitaplık ve raf görünümü
- Open Library üzerinden kitap arama ve kapak görselleri
- Okunacak, okunuyor ve okundu durumları
- Sayfa ilerlemesi, başlangıç ve bitiş tarihleri
- Kişisel notlar, tür etiketleri ve yıldızlı puanlama
- Yıllık okuma hedefi
- Gündüz ve akşam görünümü
- Kitaplık verilerini tarayıcıda yerel olarak saklama

## Yayına alma

GitHub Actions, `main` dalına yapılan her push sonrasında uygulamayı otomatik derleyip GitHub Pages'e dağıtacak şekilde yapılandırılmıştır. İlk dağıtım tamamlandığında uygulama adresi `https://iclalkucukali.github.io/folio-kitaplik/` olacaktır.

## Çalıştırma
```bash
npm install
npm run dev
```

Üretim derlemesi: `npm run build`

## Veri ve gizlilik
İlk sürümde kitaplık verileri kullanıcının tarayıcısındaki localStorage alanında saklanır. Hesap sistemi ve bulut senkronizasyonu bu sürümde bulunmaz. Kitap arama ve kapak bilgileri Open Library servisinden alınır.

## Lisans
MIT. Temel proje MIT lisanslı açık kaynak projeden uyarlanmıştır.
