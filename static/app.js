/** @typedef {{ bbox:[number,number,number,number], class:string, score:number }} CocoPred */

const MAX_SIDE = 640;
const LABEL_TH = Object.freeze({
  person: "คน",
  bicycle: "จักรยาน",
  car: "รถ",
  motorcycle: "มอเตอร์ไซค์",
  bus: "รถเมล์",
  truck: "รถบรรทุก",
  cat: "แมว",
  dog: "สุนัข",
  chair: "เก้าอี้",
  couch: "โซฟา",
  "dining table": "โต๊ะอาหาร",
  bottle: "ขวด",
  cup: "ถ้วย",
  spoon: "ช้อน",
  fork: "ส้อม",
  knife: "มีด",
  bowl: "ชาม",
  laptop: "โน้ตบุ๊ก",
  mouse: "เมาส์",
  keyboard: "คีย์บอร์ด",
  tv: "ทีวี",
  book: "หนังสือ",
  umbrella: "ร่ม",
  handbag: "กระเป๋ามือถือ",
  backpack: "กระเป๋าเป้",
});

const dropzone = document.getElementById("dropzone");
const fileInput = document.getElementById("fileInput");
const pickBtn = document.getElementById("pickBtn");
const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById("main"));
const ctx = canvas.getContext("2d");
const statusEl = document.getElementById("status");
const listEl = document.getElementById("list");
const loadModelBtn = document.getElementById("loadModelBtn");
const runBtn = document.getElementById("runBtn");
const scoreRange = document.getElementById("scoreRange");
const scoreVal = document.getElementById("scoreVal");
const maxBoxes = document.getElementById("maxBoxes");
const maxVal = document.getElementById("maxVal");
const dzThumb = /** @type {HTMLImageElement} */ (document.getElementById("dzThumb"));
const dzHint = document.getElementById("dzHint");
const dzMeta = document.getElementById("dzMeta");
const changeFileBtn = document.getElementById("changeFileBtn");
const uploadOkBanner = document.getElementById("uploadOkBanner");
const previewAnchor = document.getElementById("previewAnchor");

/** @type {ImageBitmap|null} */
let bitmap = null;
/** @type {import("@tensorflow-models/coco-ssd").ObjectDetection|null} */
let model = null;
/** @type {string|null} */
let thumbPreviewUrl = null;

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function revokeThumbPreview() {
  if (thumbPreviewUrl) {
    URL.revokeObjectURL(thumbPreviewUrl);
    thumbPreviewUrl = null;
  }
}

function resetDropzoneVisual() {
  revokeThumbPreview();
  dropzone.classList.remove("has-file");
  dropzone.dataset.state = "empty";
  dzThumb.setAttribute("hidden", "");
  dzThumb.removeAttribute("src");
  dzThumb.alt = "";
  dzMeta.setAttribute("hidden", "");
  dzMeta.textContent = "";
  changeFileBtn.setAttribute("hidden", "");
  if (uploadOkBanner) {
    uploadOkBanner.setAttribute("hidden", "");
    uploadOkBanner.innerHTML = "";
  }
  dzHint.innerHTML =
    'วางไฟล์รูป (.jpg .png …) ที่นี่ <span lang="en" class="hint-en-muted">Drag & drop or browse</span>';
}

/**
 * @param {File} file
 * @param {number} w
 * @param {number} h
 */
function showFileAttached(file, w, h) {
  revokeThumbPreview();
  thumbPreviewUrl = URL.createObjectURL(file);
  dzThumb.src = thumbPreviewUrl;
  dzThumb.alt = file.name || "";
  dzThumb.removeAttribute("hidden");
  const kb = file.size / 1024;
  const sizeStr =
    kb < 1024
      ? `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} KB`
      : `${(kb / 1024).toFixed(1)} MB`;
  dzMeta.innerHTML =
    `<span aria-hidden="true">✓</span> แนบแล้ว <span lang="en" class="meta-en-note">(Attached)</span> — ` +
    `<strong>${escapeHtml(file.name)}</strong> · ${w}×${h}px` +
    ` <span lang="en" class="meta-en-note">(${sizeStr})</span>`;
  dzMeta.removeAttribute("hidden");
  dropzone.classList.add("has-file");
  dropzone.dataset.state = "ready";
  changeFileBtn.removeAttribute("hidden");
  dzHint.innerHTML =
    'ลากรูปใหม่หรือกดเลือกรูปอื่นได้<br><span lang="en" class="hint-en-muted">Drop or use Change.</span>';

  if (uploadOkBanner) {
    uploadOkBanner.innerHTML =
      `โหลดรูป <strong>${escapeHtml(file.name)}</strong> แล้ว — ภาพเต็มแสดงในกล่อง <strong>«ภาพ + ผลการตรวจจับ»</strong> ด้านล่าง` +
      `<span class="banner-en">Image loaded — see the Preview section below (page may scroll).</span>`;
    uploadOkBanner.removeAttribute("hidden");
  }
}

function setStatus(text, err = false) {
  statusEl.textContent = text;
  statusEl.classList.toggle("err", !!err);
}

scoreRange.addEventListener("input", () => {
  scoreVal.textContent = scoreRange.value;
});
maxBoxes.addEventListener("input", () => {
  maxVal.textContent = maxBoxes.value;
});

pickBtn.addEventListener("click", () => fileInput.click());
changeFileBtn.addEventListener("click", () => fileInput.click());
fileInput.addEventListener("change", () => {
  const f = fileInput.files?.[0];
  if (f) void loadImageFile(f);
});

["dragenter", "dragover"].forEach((ev) => {
  dropzone.addEventListener(ev, (e) => {
    e.preventDefault();
    dropzone.classList.add("drag");
  });
});
["dragleave", "drop"].forEach((ev) => {
  dropzone.addEventListener(ev, (e) => {
    e.preventDefault();
    dropzone.classList.remove("drag");
  });
});
dropzone.addEventListener("drop", (e) => {
  const f = e.dataTransfer?.files?.[0];
  if (f && f.type.startsWith("image/")) void loadImageFile(f);
});

async function loadImageFile(file) {
  setStatus("โหลดรูป…");
  bitmap?.close?.();
  bitmap = null;
  try {
    bitmap = await createImageBitmap(file);
    showFileAttached(file, bitmap.width, bitmap.height);
    drawBaseline();
    queueMicrotask(() => {
      previewAnchor?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
    if (model) {
      setStatus('พร้อม — กด "วิเคราะห์รูป"');
    } else {
      setStatus("โหลดโมเดลก่อน แล้วค่อยกดวิเคราะห์");
    }
    runBtn.disabled = !model;
  } catch (e) {
    console.error(e);
    resetDropzoneVisual();
    fileInput.value = "";
    setStatus("อ่านรูปไม่สำเร็จ — ลองไฟล์อื่น", true);
  }
}

function fitSize(w, h) {
  const m = Math.max(w, h);
  if (m <= MAX_SIDE) return [w, h];
  const s = MAX_SIDE / m;
  return [Math.round(w * s), Math.round(h * s)];
}

function drawBaseline() {
  if (!bitmap || !ctx) return;
  const [nw, nh] = fitSize(bitmap.width, bitmap.height);
  canvas.width = nw;
  canvas.height = nh;
  ctx.drawImage(bitmap, 0, 0, nw, nh);
  renderList([], { afterDetection: false });
}

function cocoNameShort(en) {
  const thLabel = /** @type {Record<string,string>} */ (LABEL_TH)[en];
  return thLabel ? `${thLabel} (${en})` : en;
}

function cocoNameMarkup(en) {
  const thLabel = /** @type {Record<string,string>} */ (LABEL_TH)[en];
  if (thLabel) {
    return `<span class="coco-name"><span class="name-th" lang="th">${escapeHtml(thLabel)}</span><span class="name-en" lang="en">${escapeHtml(
      "(" + en + ")",
    )}</span></span>`;
  }
  return `<span class="coco-name"><span class="name-en-primary" lang="en">${escapeHtml(en)}</span></span>`;
}

/** @param {CocoPred[]} preds */
function drawPredictions(preds) {
  if (!bitmap || !ctx || !bitmap) return;
  drawBaseline();
  const hues = {};
  ctx.lineWidth = 2;
  ctx.font = `${Math.round(14 * (canvas.width / 640)) || 13}px "Noto Sans Thai", "Noto Sans", sans-serif`;
  preds.forEach((p, idx) => {
    const [x, y, w, h] = p.bbox;
    if (!(p.class in hues)) hues[p.class] = (idx * 47 + 210) % 360;
    const hue = hues[p.class];
    ctx.strokeStyle = `hsl(${hue}, 82%, 58%)`;
    ctx.fillStyle = `hsla(${hue}, 82%, 50%, 0.15)`;
    ctx.strokeRect(x, y, w, h);
    ctx.fillRect(x, y, w, h);
    const label = `${cocoNameShort(p.class)} · ${Math.round(p.score * 100)}%`;
    const pad = 4;
    const tw = ctx.measureText(label).width + pad * 2;
    const lh = 20;
    ctx.fillStyle = `hsl(${hue}, 75%, 42%)`;
    ctx.fillRect(x, Math.max(0, y - lh), tw, lh);
    ctx.fillStyle = "#fff";
    ctx.fillText(label, x + pad, Math.max(y - 6, 16));
  });
}

/** @param {CocoPred[]} preds @param {{ afterDetection?: boolean }} [opts] */
function renderList(preds, opts = {}) {
  const afterDetection = !!opts.afterDetection;
  listEl.innerHTML = "";
  if (!preds.length) {
    if (afterDetection) {
      listEl.innerHTML =
        '<li class="empty-hint">ไม่พบวัตถุเหนือเกณฑ์ที่ตั้งไว้ — ลองลดค่าความมั่นใจขั้นต่ำ หรือลองภาพอื่น</li>';
    } else {
      listEl.innerHTML = '<li class="empty-hint">มีรูปแล้ว — กด &quot;วิเคราะห์รูป&quot; เพื่อดูผล</li>';
    }
    return;
  }
  preds
    .slice()
    .sort((a, b) => b.score - a.score)
    .forEach((p) => {
      const li = document.createElement("li");
      li.innerHTML = `${cocoNameMarkup(p.class)}<span class="score">${Math.round(p.score * 100)}%</span>`;
      listEl.appendChild(li);
    });
}

async function ensureTf() {
  if (typeof window.tf === "undefined") {
    await new Promise((r, j) => {
      let n = 0;
      const t = setInterval(() => {
        if (typeof window.tf !== "undefined") {
          clearInterval(t);
          r(null);
          return;
        }
        if (n++ > 200) {
          clearInterval(t);
          j(new Error("TensorFlow.js failed to load / TensorFlow.js โหลดไม่สำเร็จ"));
        }
      }, 50);
    });
  }
}

loadModelBtn.addEventListener("click", async () => {
  if (typeof window.cocoSsd === "undefined") {
    setStatus('รอสคริปต์ "coco-ssd" จากเครือข่าย…');
    await new Promise((r) => setTimeout(r, 200));
  }
  if (typeof window.cocoSsd === "undefined") {
    setStatus("โหลดสคริปต์ coco-ssd ไม่สำเร็จ — เชื่อมอินเทอร์เน็ตหรือรีเฟรชหน้า", true);
    return;
  }
  loadModelBtn.disabled = true;
  setStatus("ดาวน์โหลดและประกอบโมเดล COCO SSD — ครั้งแรกอาจช้าหน่อย");
  try {
    await ensureTf();
    model = await window.cocoSsd.load({ base: "lite_mobilenet_v2" });
    setStatus('พร้อม — ถ้ามีรูปแล้วกด "วิเคราะห์รูป"');
    runBtn.disabled = !bitmap;
  } catch (e) {
    console.error(e);
    setStatus(String(e?.message || e), true);
  } finally {
    loadModelBtn.disabled = !!model;
  }
});

runBtn.addEventListener("click", async () => {
  if (!model || !bitmap) return;
  setStatus("กำลังรันในเบราว์เซอร์ของคุณ…");
  runBtn.disabled = true;
  try {
    const minScore = Number(scoreRange.value);
    const maxDet = Number(maxBoxes.value);
    /** @type {CocoPred[]} */
    const preds = await model.detect(canvas, maxDet, minScore);
    drawPredictions(preds);
    renderList(preds, { afterDetection: true });
    setStatus(`เสร็จ — พบ ${preds.length} กล่อง (ความมั่นใจขั้นต่ำ ≥ ${minScore})`);
  } catch (e) {
    console.error(e);
    setStatus(String(e?.message || e), true);
    drawBaseline();
    renderList([], { afterDetection: false });
  } finally {
    runBtn.disabled = false;
  }
});

canvas.width = 800;
canvas.height = 500;
ctx.fillStyle = "#0b0f14";
ctx.fillRect(0, 0, canvas.width, canvas.height);
ctx.fillStyle = "#5c6b7f";
ctx.font = '16px "Noto Sans Thai", "Noto Sans", sans-serif';
ctx.fillText("อัปโหลดรูปจากด้านบน", 288, 250);
