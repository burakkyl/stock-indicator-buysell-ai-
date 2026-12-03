# StockAI BuySell — İndikatör + AI Al/Sat Sinyalleri

Forex, hisse senetleri ve kriptoda **20+ teknik indikatör** ile gerçekçi al/sat sinyalleri üreten,
**AI destekli** değerlendirmeler sunan mobil uygulama. Android ve iOS'ta sorunsuz çalışır.

## Özellikler

- **32 sembol:** 8 kripto (BTC, ETH, SOL…), 6 forex, 2 emtia (altın/gümüş) + petrol, 8 ABD hissesi, 8 BIST hissesi
- **Vade dilimleri:** 1dk, 5dk, 15dk, 1sa, 4sa, 1gün
- **20+ indikatör:** EMA/SMA (20/50/200), RSI, MACD, Bollinger, Stochastic, ATR, VWAP, Ichimoku,
  Parabolic SAR, OBV, CCI, Williams %R, ROC, Momentum, ADX, MFI, Donchian, Keltner, hacim analizi…
- **Gerçekçi sinyal motoru:** Her indikatör ağırlıklı oy verir; çelişkide "BEKLE" döner.
  Güven skoru = oy birliği + ADX trend gücü + volatilite filtresi. Stop-loss / take-profit **ATR tabanlı**.
- **AI Değerlendirme:** 0-100 skor, trend/momentum/volatilite/seviye analizi, artı-eksi listesi, Türkçe özet
- **Ana Sayfa:** Günün Fırsatları (tüm piyasalar taranır), En Ucuz Hisseler, Piyasalar
- **Detay sayfası:** Herhangi bir birime dokununca açılan tam ekran inceleme ekranı — mum grafiği + katmanlar,
  **5 üzerinden puan göstergesi** (0 = Güçlü Satış … 2.5 = Nötr … 5 = Güçlü Alış, ibreli SVG kadran),
  20+ indikatör paneli, indikatör başına AL/SAT/BEKLE oyları ve AI yorumu
- **Grafik:** Mum grafiği + EMA, Bollinger, VWAP, Ichimoku, SAR katmanları
- **İzleme listesi:** Favoriler cihazda saklanır

## Veri kaynakları

- Kripto: **Binance canlı klines API** (CORS açık, anahtar gerekmez)
- Diğer semboller / çevrimdışı: deterministik sentetik üretim (GBM + rejim değişimi) —
  uygulama her zaman çalışır. Ekranda "Canlı / Simüle" rozeti görünür.

## Çalıştırma

```bash
npm install
npm run dev      # geliştirme (http://localhost:5173)
npm run build    # üretim derlemesi (dist/)
```

## Android & iOS (Capacitor)

Aynı kod PWA olarak telefona "uygulama gibi" kurulabilir (manifest + standalone).
Mağaza paketleri için Capacitor sarmalayıcı hazır:

```bash
npm run build
npx cap add android   # bir kez
npx cap add ios       # bir kez (macOS + Xcode gerekir)
npm run cap:sync      # web derlemesini native projeye kopyala
npm run cap:android   # Android Studio'da aç
npm run cap:ios       # Xcode'da aç
```

## Proje yapısı

```
src/lib/indicators.ts  # 20+ indikatör hesaplaması
src/lib/signals.ts     # ağırlıklı oylama sinyal motoru (SL/TP, güven)
src/lib/ai.ts          # açıklanabilir AI raporu (Türkçe)
src/lib/data.ts        # sembol evreni, Binance canlı veri, sentetik üretim
src/App.tsx            # mobil arayüz: Ana Sayfa / Grafik / Sinyaller / AI / İzleme
```

## ⚠️ Sorumluluk reddi

Bu uygulama **eğitim amaçlıdır, yatırım tavsiyesi değildir.** Sinyaller yalnızca teknik
indikatörlere dayanır; temel analiz, haber ve makro veriler ayrıca değerlendirilmelidir.
Kripto ve forex yüksek risk içerir; pozisyon büyüklüğü ve stop-loss yönetimi şarttır.
