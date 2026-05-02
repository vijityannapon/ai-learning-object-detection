const SIZE = 420;

/** @typedef {{ x: number, y: number, label: 0 | 1 }} Sample */

/** @type {Sample[]} */
let points = [];
let activeLabel = 0;
let lastGrid = null;
let lastWeights = null;

const main = document.getElementById("main");
const ctx = main.getContext("2d");
const chart = document.getElementById("chart");
const cctx = chart.getContext("2d");

const trainBtn = document.getElementById("trainBtn");
const clearBtn = document.getElementById("clearBtn");
const statPoints = document.getElementById("statPoints");
const statAcc = document.getElementById("statAcc");
const statLoss = document.getElementById("statLoss");
const toastWrap = document.getElementById("toastWrap");
const epochsInput = document.getElementById("epochs");
const lrInput = document.getElementById("lr");

const COL_A = "#60a5fa";
const COL_B = "#f87171";

function showToast(msg) {
  toastWrap.hidden = false;
  toastWrap.innerHTML = `<div class="toast">${msg}</div>`;
  setTimeout(() => {
    toastWrap.hidden = true;
    toastWrap.innerHTML = "";
  }, 3200);
}

function setClassButtons() {
  document.querySelectorAll("#classToggle button").forEach((btn) => {
    const v = Number(btn.dataset.label);
    btn.classList.toggle("active", v === activeLabel);
    btn.classList.toggle("a", v === 0);
    btn.classList.toggle("b", v === 1);
  });
}

document.querySelectorAll("#classToggle button").forEach((btn) => {
  btn.addEventListener("click", () => {
    activeLabel = Number(btn.dataset.label);
    setClassButtons();
  });
});

function normFromEvent(ev) {
  const r = main.getBoundingClientRect();
  const sx = (ev.clientX - r.left) / r.width;
  const sy = (ev.clientY - r.top) / r.height;
  const x = Math.max(-1, Math.min(1, sx * 2 - 1));
  const y = Math.max(-1, Math.min(1, 1 - sy * 2));
  return { x, y };
}

function addPoint(ev) {
  const { x, y } = normFromEvent(ev);
  points.push({ x, y, label: /** @type {0|1} */ (activeLabel) });
  statPoints.textContent = String(points.length);
  draw();
}

main.addEventListener("click", addPoint);

clearBtn.addEventListener("click", () => {
  points = [];
  lastGrid = null;
  lastWeights = null;
  statPoints.textContent = "0";
  statAcc.textContent = "—";
  statLoss.textContent = "—";
  drawChart([]);
  draw();
});

function drawHeat(probs, xs, ys) {
  const nx = xs.length;
  const ny = ys.length;
  const img = ctx.createImageData(SIZE, SIZE);
  const data = img.data;
  for (let py = 0; py < SIZE; py++) {
    const j = Math.floor((py / (SIZE - 1)) * (ny - 1));
    for (let px = 0; px < SIZE; px++) {
      const i = Math.floor((px / (SIZE - 1)) * (nx - 1));
      const p = probs[j][i];
      const idx = (py * SIZE + px) * 4;
      const r = Math.floor(40 + p * 120);
      const g = Math.floor(30 + (1 - p) * 60);
      const b = Math.floor(50 + p * 80);
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = 200;
    }
  }
  ctx.putImageData(img, 0, 0);
}

function drawAxes() {
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.12)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, SIZE / 2);
  ctx.lineTo(SIZE, SIZE / 2);
  ctx.moveTo(SIZE / 2, 0);
  ctx.lineTo(SIZE / 2, SIZE);
  ctx.stroke();
  ctx.restore();
}

function toPixel(x, y) {
  const px = ((x + 1) / 2) * SIZE;
  const py = ((1 - y) / 2) * SIZE;
  return { px, py };
}

function drawBoundary(w) {
  if (!w || w.length < 3) return;
  const [a, b, c] = w;
  if (Math.abs(b) < 1e-8) return;
  const x1 = -1;
  const x2 = 1;
  const y1 = -(a * x1 + c) / b;
  const y2 = -(a * x2 + c) / b;
  const p1 = toPixel(x1, y1);
  const p2 = toPixel(x2, y2);
  ctx.save();
  ctx.strokeStyle = "rgba(250,204,21,0.95)";
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(p1.px, p1.py);
  ctx.lineTo(p2.px, p2.py);
  ctx.stroke();
  ctx.restore();
}

function drawPoints() {
  for (const pt of points) {
    const { px, py } = toPixel(pt.x, pt.y);
    ctx.beginPath();
    ctx.fillStyle = pt.label === 0 ? COL_A : COL_B;
    ctx.strokeStyle = "rgba(15,20,25,0.85)";
    ctx.lineWidth = 2;
    ctx.arc(px, py, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

function draw() {
  ctx.clearRect(0, 0, SIZE, SIZE);
  if (lastGrid && lastGrid.probs) {
    drawHeat(lastGrid.probs, lastGrid.xs, lastGrid.ys);
  } else {
    ctx.fillStyle = "#0b0f14";
    ctx.fillRect(0, 0, SIZE, SIZE);
  }
  drawAxes();
  if (lastWeights) drawBoundary(lastWeights);
  drawPoints();
}

function drawChart(losses) {
  const W = chart.width;
  const H = chart.height;
  cctx.clearRect(0, 0, W, H);
  cctx.fillStyle = "#0b0f14";
  cctx.fillRect(0, 0, W, H);
  if (!losses.length) {
    cctx.fillStyle = "#8b98a8";
    cctx.font = '14px "Noto Sans Thai", "Noto Sans", sans-serif';
    cctx.fillText("รันฝึกเพื่อดู loss ลดลง", 16, H / 2);
    return;
  }
  const pad = 28;
  const minL = Math.min(...losses);
  const maxL = Math.max(...losses);
  const span = Math.max(maxL - minL, 1e-6);
  cctx.strokeStyle = "rgba(255,255,255,0.15)";
  cctx.strokeRect(pad, pad, W - pad * 2, H - pad * 2);
  cctx.beginPath();
  losses.forEach((v, i) => {
    const x = pad + (i / (losses.length - 1 || 1)) * (W - pad * 2);
    const y = pad + ((maxL - v) / span) * (H - pad * 2);
    if (i === 0) cctx.moveTo(x, y);
    else cctx.lineTo(x, y);
  });
  cctx.strokeStyle = "#22c55e";
  cctx.lineWidth = 2;
  cctx.stroke();
  cctx.fillStyle = "#8b98a8";
  cctx.font = '11px "Noto Sans Thai", "Noto Sans", sans-serif';
  cctx.fillText("epoch →", W - 56, H - 8);
  cctx.save();
  cctx.translate(12, H / 2 + 20);
  cctx.rotate(-Math.PI / 2);
  cctx.fillText("loss", 0, 0);
  cctx.restore();
}

draw();
drawChart([]);

trainBtn.addEventListener("click", async () => {
  if (points.length < 2) {
    showToast("ต้องมีอย่างน้อย 2 จุด");
    return;
  }
  const hasBoth = points.some((p) => p.label === 0) && points.some((p) => p.label === 1);
  if (!hasBoth) {
    showToast("ควรมีทั้งคลาส A และ B");
    return;
  }
  const epochs = Number(epochsInput.value);
  const lr = Number(lrInput.value);
  trainBtn.disabled = true;
  try {
    const res = await fetch("/train", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        points,
        epochs,
        learning_rate: lr,
      }),
    });
    if (!res.ok) {
      const t = await res.text();
      throw new Error(t || res.statusText);
    }
    const data = await res.json();
    lastGrid = {
      probs: data.decision_probs,
      xs: data.grid_x,
      ys: data.grid_y,
    };
    lastWeights = data.weights;
    statAcc.textContent = `${Math.round(data.accuracy * 1000) / 10}%`;
    const last = data.losses[data.losses.length - 1];
    statLoss.textContent = last != null ? last.toFixed(4) : "—";
    drawChart(data.losses);
    draw();
  } catch (e) {
    console.error(e);
    showToast("ฝึกไม่สำเร็จ — ตรวจสอบว่าเปิดเซิร์ฟเวอร์แล้ว");
  } finally {
    trainBtn.disabled = false;
  }
});

setClassButtons();
statPoints.textContent = "0";
