# Öğrenci Takip — ilk sürüm (web)

React + TypeScript + Vite. Mobil uygulamaya dönüştürmek için Capacitor eklenecek (aynı kod iOS/Android'de çalışır).

## Çalıştırma
    npm install
    npm run dev          # geliştirme
    npm run build        # dist/ (Capacitor için de bu klasör kullanılır)
    SINGLE=1 npx vite build   # tek dosyalık önizleme (dist/index.html)

## Neler var
- Öğretmen girişi: e-posta + 6 haneli doğrulama kodu, kartsız 7 günlük deneme
- Gösterge Paneli / Dikkat Kuyruğu: çalışmayan, ödevi yığılan, temposu düşen, kitabı duran
- Öğrenci Yönetimi: + Öğrenci Kaydı (ad, kademe, dersler, veli telefonu, isteğe bağlı öğrenci paneli)
- Haftalık Program: günlere görev, otomatik Tamamlandı/Gecikti/Bekliyor, geçen haftayı kopyala, öğrenci/veli bağlantısı (WhatsApp, SMS, kopyala)
- Soru takibi: ders bazında soru, D/Y/B, başarı, haftalık hedef
- Kaynak ve okuma takibi: teslim tarihine göre planın önünde/gerisinde
- Veli bağlantısı (hesapsız) ve dönem raporu (PDF = tarayıcıdan yazdır)
- Adaylar: 6 adımlı kayıt sihirbazı, 5 sekmeli aday profili, son temas uyarısı, görüşme durumu/sonucu/aranma tarihi, öğrenciye dönüştürme

## Henüz demo olanlar
- Sunucu yok: veriler tarayıcıda (localStorage). Bağlantılar yalnızca aynı tarayıcıda çalışır.
- Doğrulama kodu e-postaya gitmiyor, ekranda "demo gelen kutusu"nda gösteriliyor.
- Değişecek dosyalar: src/data/store.tsx ve src/data/auth.ts
