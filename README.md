# ☀️ StellaCode — Doğal Dilden Web Arayüzü Üretici

StellaCode, Türkçe yazılan bir isteği (örneğin *"koyu temalı bir kahve dükkanı sayfası"*) **n8n** ve **Google Gemini** ile çalışır HTML, CSS ve JavaScript koduna dönüştürür. Sonucu canlı önizler, dosya olarak kaydeder ve tek tıkla VS Code'da açar.

## Özellikler

- 🧠 **Doğal dilden kod üretimi:** Gemini ile HTML, CSS ve Vanilla JS
- ✏️ **Revizyon modu:** "Butonları mavi yap" gibi isteklerle mevcut tasarımı düzenleme
- 🎨 **Stil seçici:** Minimal, Glassmorphism, Neon, Kurumsal, Eğlenceli
- 📱 **Cihaz önizlemesi:** Masaüstü, tablet ve mobil görünüm
- 🌈 **Renkli kod görünümü** (highlight.js)
- 🕘 **Geçmiş:** Son 15 proje tarayıcıda saklanır, tek tıkla geri yüklenir
- 💾 **Dışa aktarma:** Tek HTML dosyası veya ayrı dosyalı ZIP (index.html, style.css, script.js)
- 💻 **VS Code'da aç:** n8n her projeyi diske kaydeder, buton dosyayı doğrudan VS Code'da açar
- 🛡️ **Güvenli önizleme:** Üretilen kod, ana sayfaya erişemeyen yalıtılmış bir iframe'de çalışır
- ⏱️ Yükleme süresi sayacı, iptal butonu ve `Ctrl + Enter` kısayolu

## Mimari

```
[index.html + app.js]  --POST /webhook/generate-code-->  [n8n]
                                                          ├─ Webhook
                                                          ├─ Gemini (3 kez yeniden deneme)
                                                          ├─ Kodu Hazırla (JSON ayrıştırma + önizleme paketi)
                                                          ├─ Başarılı mı?
                                                          │    ├─ evet → Dosyaya Dönüştür → Diske Kaydet → Yanıt Gönder
                                                          │    └─ hayır → Hata Yanıtı
```

## Kurulum

1. **n8n'i başlatın:** `baslat.bat` dosyasına çift tıklayın. Bu dosya, n8n'in `uretilen-projeler` klasörüne yazabilmesi için gereken ayarı yapar ve n8n'i açar.
2. **Workflow'u içe aktarın:** n8n'de (http://localhost:5678) **Workflows → Import from File** ile `My workflow.json` dosyasını seçin.
3. **Gemini kimlik bilgisini kontrol edin:** "Message a model" düğümünü açıp Google Gemini API hesabınızı seçin.
4. **Workflow'u aktif edin:** Sağ üstteki **Active** anahtarını açın.
5. `index.html` dosyasını tarayıcıda açın ve ilk isteğinizi yazın.

## Dosya kaydetme ve VS Code butonu

n8n güvenlik nedeniyle varsayılan olarak yalnızca belirli klasörlere dosya yazar. `baslat.bat`, `N8N_RESTRICT_FILE_ACCESS_TO` ayarını `uretilen-projeler` klasörüne yönlendirir. n8n'i başka bir yolla açarsanız kod yine üretilir, ancak diske kaydedilmez ve VS Code butonu uyarı verir.

Kayıt klasörünü değiştirmek isterseniz iki yeri birlikte güncelleyin:
- n8n'deki **Kodu Hazırla** düğümünde en üstteki `OUTPUT_DIR`
- `baslat.bat` içindeki `N8N_RESTRICT_FILE_ACCESS_TO`

## Ayarlar

`config.js` dosyasında webhook adresi, zaman aşımı, en fazla karakter sayısı ve geçmiş sayısı değiştirilebilir.

## Sürümler

| | İlk sürüm (`eski-surum/`) | Güncel sürüm |
|---|---|---|
| Kod üretimi ve canlı önizleme | ✅ | ✅ |
| Kopyala / İndir butonları | ❌ Çalışmıyordu | ✅ |
| VS Code'da aç | ❌ Sabit, var olmayan bir yolu açıyordu | ✅ Üretilen dosyayı açar |
| Revizyon modu, stil seçici, hazır örnekler | — | ✅ |
| Cihaz önizlemesi, renkli kod, geçmiş, ZIP | — | ✅ |
| Güvenli (sandbox) önizleme | — | ✅ |
| n8n: yeniden deneme, hata dalı, diske kaydetme | — | ✅ |

İlk sürüm, projenin nasıl geliştiğini göstermek için `eski-surum/` klasöründe olduğu gibi duruyor.

## Dosyalar

| Dosya | Açıklama |
|---|---|
| `index.html` | Arayüz |
| `style.css` | Tasarım |
| `app.js` | Arayüz mantığı |
| `config.js` | Ayarlar |
| `My workflow.json` | n8n workflow'u |
| `baslat.bat` | n8n'i doğru ayarlarla başlatır |
| `uretilen-projeler/` | Üretilen projelerin kaydedildiği klasör |
| `eski-surum/` | Projenin ilk sürümü |
