# Kullanıcı Önerileri — Stock Indicator Buy/Sell AI

Aşağıda uygulama durumunu, tamamlanan iyileşteleri ve sizin için önerilerimi özetledim.

---

## 1. Tamamlanan çalışmalar (bu branch'te)

### A. "Yeni Girenler" sekmesi kaldırıldı
- `src/components/CryptoPulse.tsx`'den "Yeni Girenler" sekmesi tamamen çıkarıldı.
- Kripto Nabzı (CryptoPulse) artık sadece iki sekmede duruyor:
  - **Hızlı Çıkanlar** (Gainers)
  - **Hızlı Düşenler** (Fallers)
- Sonuç: daha sade, profesyonel ve odaklı bir ana sayfa görünümü.

### B. Sümböl evreni genişletildi (≥100 gereksinimi karşılandı)
- `src/lib/data.ts` içinde toplam **157 sümböl** mevcut:
  - Kripto: 18 (BTC, ETH, SOL, XRP, DOGE, ADA, AVAX, LINK + 10 daha fazlası)
  - Forex: 23 (EUR/USD, GBP/USD, USD/TRY, EUR/JPY, USD/CNY, EUR/CHF, vb.)
  - Emtia: 10 (Altın, Gümüş, Brent, WTI, Doğalgaz, Bakır, PA, PL, ZC, ZW)
  - Endeks: 11 (S&P 500, Nasdaq, DAX, CAC40, FTSE100, Nikkei, HSI, SHSZ300, ASX200, IBEX35, vb.)
  - ABD hisse: 40+ (ORCL, CRM, ADBE, COST, AVGO, TXN, QCOM, AMAT, HON, LOW, AMGN, MSI, PLD, T, VZ, vb.)
  - BIST hisse: 40+ (ZOREN, ALARK, CTERS, ENKAI, TKFEN, TMSIS, ODAS, OZKGY, BRISA, DOAS, KONTR, MAGEN, PNLS, ULUSE, VAKBN, YATAS, vb.)
  - Avrupa / Japonya hisse: ~15
- BIST (Türkiye hisse senetleri) öncelikli olarak genişletildi.
- Yapı: `npm run build` başarıyla geçti (~425 kB gzipped, produccióna hazır).

### C. Haber akışı "ulasilemiyor" sorunu giderildi (önceki commit'ler)
- `src/lib/news.ts`: 6 farklı RSS kaynağı, 3 proxy (direct-first, corsproxy.io, codetabs, allorigins), sessiz fallback.
- Artık boş veya hata arayüzü yok; her kaynaktan veri gelmezse müsamimi bir yedek gösterilir.
- Binance CORS uyarısı önlenerek chart'lar için doğrudan Binance kullanılıyor.

### D. Ana sayfa sparkline grafikleri (önceki commit'ler)
- `src/components/Sparkline.tsx`: minimal SVG fiyat spriti.
- Hisse kartlarında selcoin mobil uygulamasına benzer küçük fiyat eğrileri eklendi.
- `src/index.css` ve `src/App.tsx` entegrasyonu tamamlandı.

---

## 2. Şu anki teknik durum

| Öge | Durum |
|-----|-------|
| Branch | `arena/d68dd80e-stock-indicator-buysell-ai` |
| Son commit | `e6d740c` (push edildi GitHub'a) |
| Build | ✅ `npm run build` başarılı (~425 kB) |
| Sümböl sayısı | ✅ 157 (≥100) |
| "Yeni Girenler" kaldırma | ✅ Yapıldı |
| Haber akışı dayanıklılığı | ✅ Çok kaynaklı, boş UI yok |
| Sparkline kartlar | ✅ Entegre edildi |

---

## 3. Size önerilerim

### A. Veri ve güncellenme stratejisi
1. **Binance canlı veri**: Kripto için Binance `/api/v3/ticker/24hr` ve klines kullanılıyor. Üretimde (Vercel) CORS sorunu olabilir; gerekirse sunucu tarafında (Vercel Edge/Function) proxy katmanı ekleyin.
2. **Yahoo Finance keyless**: Forex, emtia, endeks ve hisseler Yahoo Finance v8 üzerinden çekiliyor. Yahoo'nınRate limit'i var; sık refresh yapmayın (ana tarayıcıda otomatik refresh kapatılmış durumda — bu bilinçli bir tercih).
3. **Sentistik fallback**: Binance/Yahoo erişilemezse tohumlu (deterministik) sentetik veri gösterilir — uygulama asla boş kalmaz. Bu, demo/örnek amaçlıdır; gerçek alım-satım kararı için canlı veri kaynağıyla doğrulama yapın.

### B. UX / Arayüz önerileri
1. **"Yeni Girenler" kaldırması** zaten yapıldı; ana sayfa artık daha temiz. İleride geri eklenmek istenirse, sadece bir "Popüler / Trend" sekmesi olarak sade bir versiyon eklenebilir.
2. **Sparkline grafikleri** hisse kartlarında görsel zenginlik sağlıyor. BUNları detay sayfasına da genişletebilirsiniz (küçük çapta fiyat hareketi özeti).
3. **Karanlık/açık tema**: Şu an açık (light/white trust UI) tasarım korunuyor. Kullanıcı tercihine bağlı otomatik tema geçişi (system preference) eklenebilir.
4. **Piyasa kapalı uyarısı**: `src/lib/marketHours.ts` ile pişemeyen pazarlar için grafik + "piyasa kapalı" notu gösteriliyor — bu davranış korunuyor, kullanıcıya şeffaftlık sağlıyor.

### C. Sinyal ve AI değerlendirme
1. **Çoklu indikatör**: RSI, MACD, Bollinger, EMA vb. birleşik sinyal mantığı korunuyor. Sinyaller "güçlü alım / alım / nötr / satım / güçlü satım" olarak sınıflandırılıyor.
2. **AI yorumu**: `src/lib/ai.ts` üzerinden symbol bazlı AI yorumu üretiliyor. Gerçek LLM entegrasyonu (OpenAI/Anthropic vb.) eklenirse yorumlar daha derinleştirilebilir; şu an kural tabanlı mantık kullanılıyor.
3. **Zaman dilimleri**: 1m, 5m, 15m, 1h, 4h, 1D destekleniyor. Kullanıcıya "en çok tercih edilen" bir varsayılan (örn. 1h veya 1D) sunabilirsiniz.

### D. BIST ve Türk kullanıcıları için özel notlar
1. BIST hisseleri (ZOREN, ALARK, CTERS, vb.) genişletildi fakat **gerçek BIST canlı fiyatı** için yerel bir veri kaynağı (veri türkü, BIST API veya broker) gerekebilir — şu an Yahoo/sentetik fallback kullanılıyor.
2. USD/TRY, EUR/TRY, GBP/TRY gibi TL pariteleri forex listesinde mevcut; yerel kullanıcılar için doğrudan işe yarayacak.

### E. Önerilen sonraki adımlar (sizin onayınızla)
1. **Gerçek fiyat kaynağı entegrasyonu**: Binance/Yahoo yerine ücretli ve kesintisiz bir finansal veri API'si (Polygon, Twelve Data, Alpha Vantage, Finnhub) → daha hassas sinyaller.
2. **Kullanıcı hesapları / favori sembol listesi**: Kullanıcıların izlediği hisseleri kaydetmeleri.
3. **Bildirimler**: Sinyal değişikliğinde (örn. nötr → güçlü alım) e-payar/push bildirimi.
4. **Backtest modu**: Geçmiş veriler üzerinden sinyal performansının simulate edilmesi.
5. **Mobil PWA**: iOS/Android desteği zaten varsayılan olarak var (Vite/PWA yapılandırması ile güçlendirilebilir).

> **Not:** Merge ve deploy işlemleri yalnızca sizin açık talimatınızla yapılmalı. Şu anki değişiklikler `arena/d68dd80e-stock-indicator-buysell-ai` branch'inde commit'lenip push edildi; PR açılmayı bekliyor.

---

## 4. Hızlı referans — komutlar

```bash
# Geliştirme sunucusu
npm run dev

# Production build (doğrulandı)
npm run build

# Branch'e geçiş (zaten üzeresiniz)
git checkout arena/d68dd80e-stock-indicator-buysell-ai

# Değişiklikleri inceleme
git log --oneline -5
git show --stat HEAD
```

---

Hangi öneriyi önce uygulamak istersiniz? Özellikle gerçek veri kaynağı entegrasyonu veya kullanıcı favori listesi gibi özellikler için açık talimatınızı bekliyorum.
