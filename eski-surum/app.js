const WEBHOOK_URL = "http://localhost:5678/webhook/generate-code";

const promptInput = document.getElementById("promptInput");
const generateBtn = document.getElementById("generateBtn");
const statusBox = document.getElementById("statusBox");
const statusMsg = document.getElementById("statusMsg");

const previewFrame = document.getElementById("previewFrame");
const htmlCode = document.getElementById("htmlCode");
const cssCode = document.getElementById("cssCode");
const jsCode = document.getElementById("jsCode");
const copyBtn = document.getElementById("copyBtn");

// Sekme Değiştirme Mantığı
const tabButtons = document.querySelectorAll(".tab-btn");
const tabPanes = document.querySelectorAll(".tab-pane");
let currentTab = "preview";

tabButtons.forEach(btn => {
  btn.addEventListener("click", () => {
    tabButtons.forEach(b => b.classList.remove("active"));
    tabPanes.forEach(p => p.classList.remove("active"));

    btn.classList.add("active");
    currentTab = btn.dataset.tab;
    document.getElementById(`${currentTab}Pane`).classList.add("active");
  });
});

// Kodu Gönderme ve n8n'den Yanıt Alma
generateBtn.addEventListener("click", async () => {
  const promptText = promptInput.value.trim();
  if (!promptText) {
    alert("Lütfen yapmak istediğiniz arayüzü tarif edin!");
    return;
  }

  generateBtn.disabled = true;
  statusBox.classList.remove("hidden");
  statusMsg.innerText = "Yapay zeka arayüzü kodluyor, lütfen bekleyin...";

  try {
    const response = await fetch(WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: promptText })
    });

    if (!response.ok) {
      throw new Error("n8n bağlantı hatası oluştu!");
    }

    const data = await response.json();

    // Kodları sekmelere yerleştir
    htmlCode.textContent = data.html || "<!-- HTML bulunamadı -->";
    cssCode.textContent = data.css || "/* CSS bulunamadı */";
    jsCode.textContent = data.js || "// JS bulunamadı";

    // Canlı iframe içine tam paketi yükle
    if (data.full_bundle) {
      previewFrame.srcdoc = data.full_bundle;
    }

    statusMsg.innerText = "Tamamlandı: " + (data.summary || "Arayüz hazır!");
  } catch (err) {
    console.error(err);
    statusMsg.innerText = "Hata oluştu! n8n açık mı ve 'Listen for test event' butonuna basıldı mı?";
  } finally {
    generateBtn.disabled = false;
  }
});
document.getElementById('btn-vscode').style.display = 'inline-block';
// Aktif Sekmedeki Kodu Kopyalama
copyBtn.addEventListener("click", () => {
  let textToCopy = "";
  if (currentTab === "html") textToCopy = htmlCode.textContent;
  else if (currentTab === "css") textToCopy = cssCode.textContent;
  else if (currentTab === "js") textToCopy = jsCode.textContent;
  else if (currentTab === "preview") textToCopy = previewFrame.srcdoc;

  navigator.clipboard.writeText(textToCopy).then(() => {
    copyBtn.innerText = "✅ Kopyalandı!";
    setTimeout(() => copyBtn.innerText = "📋 Kopyala", 2000);
  });
});
let currentBundle = "";

// n8n'den veri geldiği yerde (fetch'in data.full_bundle aldığı satırda):
// currentBundle = data.full_bundle;
// document.getElementById('download-btn').style.display = 'block';

document.getElementById('download-btn').addEventListener('click', () => {
  const blob = new Blob([currentBundle], { type: 'text/html' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'index.html';
  a.click();
});