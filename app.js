// ============================================================
// StellaCode — Arayüz mantığı
// ============================================================
const CONFIG = Object.assign({
  WEBHOOK_URL: "http://localhost:5678/webhook/generate-code",
  TIMEOUT_MS: 180000,
  MAX_PROMPT_LENGTH: 2000,
  MAX_HISTORY: 15
}, window.STELLA_CONFIG || {});

const HISTORY_KEY = "stellacode-history";

// ---------- Öğeler ----------
const $ = (id) => document.getElementById(id);
const promptInput = $("promptInput");
const promptLabel = $("promptLabel");
const charCount = $("charCount");
const styleSelect = $("styleSelect");
const reviseToggle = $("reviseToggle");
const reviseToggleWrap = $("reviseToggleWrap");
const generateBtn = $("generateBtn");
const cancelBtn = $("cancelBtn");
const btnSpinner = $("btnSpinner");
const btnText = $("btnText");
const statusBox = $("statusBox");
const statusMsg = $("statusMsg");
const statusTimer = $("statusTimer");
const previewFrame = $("previewFrame");
const emptyState = $("emptyState");
const htmlCode = $("htmlCode");
const cssCode = $("cssCode");
const jsCode = $("jsCode");
const copyBtn = $("copyBtn");
const downloadBtn = $("downloadBtn");
const zipBtn = $("zipBtn");
const vscodeBtn = $("vscodeBtn");
const historyList = $("historyList");
const clearHistoryBtn = $("clearHistoryBtn");

// ---------- Durum ----------
let current = null;          // { prompt, summary, html, css, js, full_bundle, file_path, file_saved, file_error, created_at }
let currentTab = "preview";
let abortController = null;
let timerInterval = null;

// ---------- Yardımcılar ----------
function toast(message, type = "info", duration = 3500) {
  const el = document.createElement("div");
  el.className = `toast toast-${type}`;
  el.textContent = message;
  $("toastContainer").appendChild(el);
  requestAnimationFrame(() => el.classList.add("show"));
  setTimeout(() => {
    el.classList.remove("show");
    setTimeout(() => el.remove(), 300);
  }, duration);
}

function setStatus(message, type = "info") {
  statusBox.classList.remove("hidden", "status-error", "status-success");
  if (type === "error") statusBox.classList.add("status-error");
  if (type === "success") statusBox.classList.add("status-success");
  statusMsg.textContent = message;
}

function buildBundle(data) {
  const safeJs = (data.js || "").replace(/<\/script>/gi, "<\\/script>");
  return `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${(data.summary || "StellaCode Projesi").replace(/[<>]/g, "").slice(0, 60)}</title>
  <style>
${data.css || ""}
  </style>
</head>
<body>
${data.html || ""}
  <script>
${safeJs}
  </script>
</body>
</html>`;
}

function highlight(el, code) {
  el.textContent = code;
  if (window.hljs) {
    el.removeAttribute("data-highlighted");
    try { window.hljs.highlightElement(el); } catch (e) { /* renklendirme olmadan devam */ }
  }
}

function downloadBlob(content, fileName, type) {
  const blob = content instanceof Blob ? content : new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch (e) {
    // file:// gibi durumlarda yedek yöntem
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
  }
}

function formatDate(iso) {
  try {
    return new Date(iso).toLocaleString("tr-TR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
  } catch (e) { return ""; }
}

// ---------- Sonucu ekrana bas ----------
function renderResult(data) {
  current = data;
  current.full_bundle = data.full_bundle || buildBundle(data);

  highlight(htmlCode, data.html || "<!-- HTML bulunamadı -->");
  highlight(cssCode, data.css || "/* CSS bulunamadı */");
  highlight(jsCode, data.js || "// JS bulunamadı");

  previewFrame.srcdoc = current.full_bundle;
  emptyState.classList.add("hidden");
  previewFrame.classList.add("visible");

  copyBtn.disabled = false;
  downloadBtn.disabled = false;
  zipBtn.disabled = !window.JSZip;
  vscodeBtn.disabled = false;
  vscodeBtn.title = data.file_saved && data.file_path ? data.file_path : "Dosya diske kaydedilemedi";
  vscodeBtn.classList.toggle("warn", !(data.file_saved && data.file_path));

  reviseToggle.disabled = false;
  reviseToggleWrap.title = "Açıkken yeni isteğiniz mevcut tasarıma uygulanır";
}

// ---------- Üretme ----------
async function generate() {
  const promptText = promptInput.value.trim();
  if (!promptText) {
    toast("Lütfen yapmak istediğiniz arayüzü tarif edin.", "error");
    promptInput.focus();
    return;
  }
  if (promptText.length > CONFIG.MAX_PROMPT_LENGTH) {
    toast(`İstek en fazla ${CONFIG.MAX_PROMPT_LENGTH} karakter olabilir.`, "error");
    return;
  }

  const isRevision = reviseToggle.checked && current;
  const payload = {
    prompt: promptText,
    style: styleSelect.value,
    previous: isRevision ? { html: current.html, css: current.css, js: current.js } : null
  };

  setLoading(true, isRevision);
  abortController = new AbortController();
  const timeoutId = setTimeout(() => abortController.abort("timeout"), CONFIG.TIMEOUT_MS);

  try {
    const response = await fetch(CONFIG.WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: abortController.signal
    });

    let data = null;
    try { data = await response.json(); } catch (e) { /* JSON değilse aşağıda ele alınır */ }

    if (!response.ok || !data || data.success === false) {
      const msg = (data && (data.error || data.message)) || `n8n ${response.status} hatası döndürdü.`;
      throw new Error(msg);
    }

    data.prompt = isRevision ? `${current.prompt} → ${promptText}` : promptText;
    data.created_at = data.created_at || new Date().toISOString();
    renderResult(data);
    saveToHistory(data);

    setStatus("✅ " + (data.summary || "Arayüz hazır!"), "success");
    if (data.file_saved === false) {
      toast("Kod üretildi ama diske kaydedilemedi. README'deki 'Dosya kaydetme' adımına bakın.", "error", 6000);
    }
    switchTab("preview");
    if (isRevision) promptInput.value = "";
    updateCharCount();
  } catch (err) {
    console.error(err);
    if (abortController.signal.aborted) {
      const reason = abortController.signal.reason;
      setStatus(reason === "timeout" ? "⏱️ İstek zaman aşımına uğradı. Tekrar deneyin." : "İstek iptal edildi.", "error");
    } else if (err instanceof TypeError) {
      setStatus("🔌 n8n'e ulaşılamadı. n8n açık mı ve workflow aktif mi?", "error");
    } else {
      setStatus("⚠️ " + err.message, "error");
    }
  } finally {
    clearTimeout(timeoutId);
    abortController = null;
    setLoading(false);
  }
}

function setLoading(isLoading, isRevision = false) {
  generateBtn.disabled = isLoading;
  btnSpinner.classList.toggle("hidden", !isLoading);
  cancelBtn.classList.toggle("hidden", !isLoading);
  btnText.textContent = isLoading
    ? (isRevision ? "Düzenleniyor..." : "Kodlanıyor...")
    : (reviseToggle.checked && current ? "✏️ Değişikliği Uygula" : "⚙️ Arayüzü ve Kodları Üret");

  clearInterval(timerInterval);
  if (isLoading) {
    const start = Date.now();
    setStatus(isRevision ? "Yapay zeka mevcut tasarımı düzenliyor..." : "Yapay zeka arayüzü kodluyor...");
    statusTimer.textContent = "0 sn";
    timerInterval = setInterval(() => {
      statusTimer.textContent = Math.floor((Date.now() - start) / 1000) + " sn";
    }, 1000);
  } else {
    statusTimer.textContent = "";
  }
}

// ---------- Sekmeler ----------
function switchTab(tab) {
  currentTab = tab;
  document.querySelectorAll(".tab-btn").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
  document.querySelectorAll(".tab-pane").forEach((p) => p.classList.toggle("active", p.id === `${tab}Pane`));
  $("deviceToggle").classList.toggle("hidden", tab !== "preview");
}

document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => switchTab(btn.dataset.tab));
});

// ---------- Cihaz önizlemesi ----------
document.querySelectorAll(".device-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".device-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    previewFrame.style.width = btn.dataset.width;
    previewFrame.classList.toggle("framed", btn.dataset.width !== "100%");
  });
});

// ---------- Butonlar ----------
copyBtn.addEventListener("click", async () => {
  if (!current) return;
  const map = { html: current.html, css: current.css, js: current.js, preview: current.full_bundle };
  await copyText(map[currentTab] || "");
  copyBtn.textContent = "✅ Kopyalandı";
  setTimeout(() => (copyBtn.textContent = "📋 Kopyala"), 2000);
});

downloadBtn.addEventListener("click", () => {
  if (!current) return;
  downloadBlob(current.full_bundle, current.file_name || "index.html", "text/html");
});

zipBtn.addEventListener("click", async () => {
  if (!current || !window.JSZip) return;
  const zip = new JSZip();
  const title = (current.summary || "StellaCode Projesi").replace(/[<>]/g, "").slice(0, 60);
  zip.file("index.html", `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
${current.html || ""}
  <script src="script.js"></script>
</body>
</html>`);
  zip.file("style.css", current.css || "");
  zip.file("script.js", current.js || "");
  const blob = await zip.generateAsync({ type: "blob" });
  const base = (current.file_name || "stellacode-projesi.html").replace(/\.html$/, "");
  downloadBlob(blob, `${base}.zip`);
});

vscodeBtn.addEventListener("click", () => {
  if (!current) return;
  if (!current.file_saved || !current.file_path) {
    toast("Bu proje diske kaydedilmedi. n8n'i baslat.bat ile açıp tekrar üretin.", "error", 6000);
    return;
  }
  const path = current.file_path.replace(/\\/g, "/");
  window.location.href = "vscode://file/" + encodeURI(path);
});

cancelBtn.addEventListener("click", () => abortController && abortController.abort("user"));
generateBtn.addEventListener("click", generate);

promptInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
    e.preventDefault();
    if (!generateBtn.disabled) generate();
  }
});

// ---------- Karakter sayacı ----------
function updateCharCount() {
  const len = promptInput.value.length;
  charCount.textContent = `${len} / ${CONFIG.MAX_PROMPT_LENGTH}`;
  charCount.classList.toggle("over", len > CONFIG.MAX_PROMPT_LENGTH);
}
promptInput.addEventListener("input", updateCharCount);

// ---------- Örnek istekler ----------
document.querySelectorAll(".chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    promptInput.value = chip.dataset.prompt;
    reviseToggle.checked = false;
    reviseToggle.dispatchEvent(new Event("change"));
    updateCharCount();
    promptInput.focus();
  });
});

// ---------- Revizyon modu ----------
reviseToggle.addEventListener("change", () => {
  const on = reviseToggle.checked && current;
  promptLabel.textContent = on ? "Mevcut tasarımda neyi değiştirelim?" : "Nasıl bir web arayüzü istiyorsunuz?";
  promptInput.placeholder = on
    ? "Örnek: Butonları maviye çevir ve sayfanın altına bir iletişim formu ekle"
    : "Örnek: Koyu temalı, menü kartları olan ve sepete ekle butonu bulunan modern bir kahve dükkanı sayfası...";
  btnText.textContent = on ? "✏️ Değişikliği Uygula" : "⚙️ Arayüzü ve Kodları Üret";
});

// ---------- Geçmiş ----------
function loadHistory() {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY)) || [];
  } catch (e) {
    return [];
  }
}

function storeHistory(items) {
  // Kota dolarsa en eski kayıtları silerek tekrar dene
  while (items.length) {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(items));
      return;
    } catch (e) {
      items.pop();
    }
  }
  try { localStorage.removeItem(HISTORY_KEY); } catch (e) {}
}

function saveToHistory(data) {
  const entry = {
    id: Date.now(),
    prompt: data.prompt,
    summary: data.summary,
    html: data.html,
    css: data.css,
    js: data.js,
    file_name: data.file_name,
    file_path: data.file_path,
    file_saved: data.file_saved,
    created_at: data.created_at
  };
  const items = [entry, ...loadHistory()].slice(0, CONFIG.MAX_HISTORY);
  storeHistory(items);
  renderHistory();
}

function renderHistory() {
  const items = loadHistory();
  historyList.innerHTML = "";
  if (!items.length) {
    historyList.innerHTML = '<li class="history-empty">Üretilen projeler burada listelenir.</li>';
    return;
  }
  items.forEach((item) => {
    const li = document.createElement("li");
    li.className = "history-item";

    const info = document.createElement("button");
    info.className = "history-open";
    info.title = item.prompt || "";
    const title = document.createElement("span");
    title.className = "history-title";
    title.textContent = item.summary || item.prompt || "Proje";
    const date = document.createElement("span");
    date.className = "history-date";
    date.textContent = formatDate(item.created_at);
    info.append(title, date);
    info.addEventListener("click", () => {
      renderResult(Object.assign({}, item));
      switchTab("preview");
      setStatus("📂 Geçmişten yüklendi: " + (item.summary || ""), "success");
    });

    const del = document.createElement("button");
    del.className = "history-delete";
    del.title = "Sil";
    del.textContent = "🗑";
    del.addEventListener("click", () => {
      storeHistory(loadHistory().filter((h) => h.id !== item.id));
      renderHistory();
    });

    li.append(info, del);
    historyList.appendChild(li);
  });
}

clearHistoryBtn.addEventListener("click", () => {
  if (!loadHistory().length) return;
  if (confirm("Tüm geçmiş silinsin mi?")) {
    storeHistory([]);
    renderHistory();
  }
});

// ---------- Başlangıç ----------
charCount.textContent = `0 / ${CONFIG.MAX_PROMPT_LENGTH}`;
renderHistory();
