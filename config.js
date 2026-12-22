// StellaCode ayarları — n8n adresin değişirse sadece burayı düzenle.
window.STELLA_CONFIG = {
  // n8n webhook adresi (workflow aktifken /webhook/, test modunda /webhook-test/)
  WEBHOOK_URL: "http://localhost:5678/webhook/generate-code",

  // Yapay zekanın yanıtı için en fazla bekleme süresi (milisaniye)
  TIMEOUT_MS: 180000,

  // İstek kutusuna yazılabilecek en fazla karakter
  MAX_PROMPT_LENGTH: 2000,

  // Geçmişte tutulacak en fazla proje sayısı
  MAX_HISTORY: 15
};
