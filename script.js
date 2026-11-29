// TRANSITION SYSTEM - script.js
// 動きは全部このファイルで管理する。下位ページでも共通で読み込むため、
// 要素が無いページでは何も起きないよう、すべて存在チェックをしてから動かす。

// フッターの年を自動表示
const yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = new Date().getFullYear();

// BGMボタン：audio/bgm.mp3（MusMus）をループ再生／停止する
// 音源はボタンを押したときだけ読み込む（ページ表示を重くしないため）
const bgmButton = document.getElementById("bgmButton");
if (bgmButton) {
let bgmAudio = null;
bgmButton.addEventListener("click", async () => {
if (!bgmAudio) {
bgmAudio = new Audio("audio/bgm.mp3");
bgmAudio.loop = true;
}
if (bgmAudio.paused) {
try {
await bgmAudio.play();
bgmButton.textContent = "♪ BGM STOP";
} catch (e) {
bgmButton.textContent = "♪ BGM START";
}
} else {
bgmAudio.pause();
bgmButton.textContent = "♪ BGM START";
}
});
}

// コミュニティー投稿例の窓（戻る／次へ、1 / 8 表示）
// 投稿例はコミュニティーページの投稿例と同期：index.html内の post-card を差し替える
const postCards = document.querySelectorAll("[data-post-card]");
const postPage = document.getElementById("postPage");
const postPrev = document.getElementById("postPrev");
const postNext = document.getElementById("postNext");
if (postCards.length && postPage && postPrev && postNext) {
let idx = 0;
const render = () => {
postCards.forEach((c, i) => { c.style.display = i === idx ? "block" : "none"; });
postPage.textContent = (idx + 1) + " / " + postCards.length;
postPrev.disabled = idx === 0;
postNext.disabled = idx === postCards.length - 1;
const w = document.getElementById("postWindow");
if (w) w.scrollTop = 0;
};
postPrev.addEventListener("click", () => { if (idx > 0) { idx--; render(); }});
postNext.addEventListener("click", () => { if (idx < postCards.length - 1) { idx++; render(); }});
render();
}

// Information check：窓は1枠を共有し、タブで「相場チェック／通貨強弱」を切り替える
// 相場チェックは info.json の日付別アーカイブ（days）から表示する。旧形式（単一）にも互換対応
const infoButton = document.getElementById("infoButton");
const infoTitle = document.getElementById("infoTitle");
const infoUpdated = document.getElementById("infoUpdated");
const infoBody = document.getElementById("infoBody");
const infoDateLabel = document.getElementById("infoDateLabel");
const infoPrev = document.getElementById("infoPrev");
const infoNext = document.getElementById("infoNext");
const tabMarket = document.getElementById("tabMarket");
const tabStrength = document.getElementById("tabStrength");
const viewMarket = document.getElementById("viewMarket");
const viewStrength = document.getElementById("viewStrength");
let infoDays = [];
let infoIdx = -1;
const INFO_WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];
function formatInfoDate(ds) {
const p = ds.split("-").map(Number);
if (p.length !== 3 || isNaN(p[0])) return ds;
const w = INFO_WEEKDAYS[new Date(p[0], p[1] - 1, p[2]).getDay()];
return p[0] + "年" + p[1] + "月" + p[2] + "日（" + w + "）";
}
function renderInfoDay() {
if (!infoBody) return;
if (infoIdx < 0 || !infoDays.length) {
if (infoTitle) infoTitle.textContent = "Information";
if (infoUpdated) infoUpdated.textContent = "";
infoBody.textContent = "現在、新しいお知らせはありません。";
if (infoDateLabel) infoDateLabel.textContent = "";
if (infoPrev) infoPrev.disabled = true;
if (infoNext) infoNext.disabled = true;
return;
}
const d = infoDays[infoIdx];
if (infoTitle) infoTitle.textContent = d.title || "Information";
if (infoUpdated) infoUpdated.textContent = d.updated ? "更新：" + d.updated : "";
infoBody.textContent = d.body || "";
if (infoDateLabel) infoDateLabel.textContent = formatInfoDate(d.date);
if (infoPrev) infoPrev.disabled = infoIdx <= 0;
if (infoNext) infoNext.disabled = infoIdx >= infoDays.length - 1;
const card = document.getElementById("infoCard");
if (card) card.scrollTop = 0;
}
function loadInfo() {
if (!infoBody) return;
fetch("info.json?t=" + Date.now())
.then((r) => { if (!r.ok) throw new Error("info"); return r.json(); })
.then((d) => {
let days = [];
if (d && d.days) {
days = Object.keys(d.days).sort().map((k) => ({ date: k, title: d.days[k].title, updated: d.days[k].updated, body: d.days[k].body }));
} else if (d && (d.title || d.body)) {
const dt = (d.updated || "").slice(0, 10) || "----";
days = [{ date: dt, title: d.title, updated: d.updated, body: d.body }];
}
infoDays = days;
infoIdx = infoDays.length - 1;
renderInfoDay();
})
.catch(() => { infoDays = []; infoIdx = -1; renderInfoDay(); });
}
if (infoPrev) infoPrev.addEventListener("click", () => { if (infoIdx > 0) { infoIdx--; renderInfoDay(); } });
if (infoNext) infoNext.addEventListener("click", () => { if (infoIdx < infoDays.length - 1) { infoIdx++; renderInfoDay(); } });
function showInfoTab(which) {
const isMarket = which === "market";
if (viewMarket) viewMarket.hidden = !isMarket;
if (viewStrength) viewStrength.hidden = isMarket;
if (tabMarket) tabMarket.classList.toggle("is-active", isMarket);
if (tabStrength) tabStrength.classList.toggle("is-active", !isMarket);
const card = document.getElementById("infoCard");
if (card) card.scrollTop = 0;
if (!isMarket) loadStrength();
}
if (tabMarket) tabMarket.addEventListener("click", () => showInfoTab("market"));
if (tabStrength) tabStrength.addEventListener("click", () => showInfoTab("strength"));
if (infoBody) loadInfo();
if (infoButton) infoButton.addEventListener("click", () => { loadInfo(); if (viewStrength && !viewStrength.hidden) loadStrength(); });

// 通貨強弱グラフ：strength.json（1時間ごとに自動更新）を読み込んで描く
const STRENGTH_COLORS = { USD: "#e5e7eb", EUR: "#4da3ff", GBP: "#c084fc", JPY: "#ffd83d", AUD: "#34d399", NZD: "#2dd4bf", CAD: "#fb923c", CHF: "#f87171" };
const STRENGTH_ORDER = ["USD", "EUR", "GBP", "JPY", "AUD", "NZD", "CAD", "CHF"];
function loadStrength() {
const canvas = document.getElementById("strengthChart");
const latestBox = document.getElementById("strengthLatest");
if (!canvas || !latestBox) return;
fetch("strength.json?t=" + Date.now())
.then((r) => { if (!r.ok) throw new Error("strength"); return r.json(); })
.then((d) => {
const points = (d.points || []).filter((p) => p && p.scores);
if (!points.length) { latestBox.textContent = "通貨強弱データは準備中です。"; return; }
// 最新ランキング（強い順）
const last = points[points.length - 1];
const ranking = STRENGTH_ORDER.slice().sort((a, b) => (last.scores[b] || 0) - (last.scores[a] || 0));
latestBox.innerHTML = "最新（" + last.time + "）強い順：<br>" + ranking.map((c) => {
const v = last.scores[c] || 0;
return "<span style=\"color:" + STRENGTH_COLORS[c] + "\">●</span> " + c + " " + (v >= 0 ? "+" : "") + v.toFixed(2);
}).join("　");
// グラフ描画
const dpr = window.devicePixelRatio || 1;
const W = canvas.clientWidth || 600;
const H = 220;
canvas.width = W * dpr;
canvas.height = H * dpr;
const ctx = canvas.getContext("2d");
ctx.scale(dpr, dpr);
const padL = 34, padR = 8, padT = 10, padB = 40;
const iw = W - padL - padR, ih = H - padT - padB;
let maxAbs = 0.1;
points.forEach((p) => STRENGTH_ORDER.forEach((c) => { maxAbs = Math.max(maxAbs, Math.abs(p.scores[c] || 0)); }));
const x = (i) => padL + (points.length === 1 ? iw / 2 : (iw * i) / (points.length - 1));
const y = (v) => padT + ih / 2 - (v / maxAbs) * (ih / 2);
ctx.strokeStyle = "rgba(255,255,255,0.35)";
ctx.fillStyle = "rgba(255,255,255,0.55)";
ctx.font = "10px sans-serif";
ctx.beginPath(); ctx.moveTo(padL, y(0)); ctx.lineTo(W - padR, y(0)); ctx.stroke();
ctx.fillText("+" + maxAbs.toFixed(2), 2, y(maxAbs) + 3);
ctx.fillText("-" + maxAbs.toFixed(2), 2, y(-maxAbs) + 3);
ctx.fillText(points[0].time, padL, H - 6);
const lastLabel = points[points.length - 1].time;
ctx.fillText(lastLabel, W - padR - ctx.measureText(lastLabel).width, H - 6);
// 市場開始の縦線（東京9:00／ロンドン夏16:00・冬17:00／NY夏22:30・冬23:30、日本時間）
const dateParts = (d.date || "").split("-").map(Number);
const baseDate = (dateParts.length === 3 && dateParts[0]) ? new Date(dateParts[0], dateParts[1] - 1, dateParts[2]) : new Date();
function lastSunday(year, monthIdx) { const dt = new Date(year, monthIdx + 1, 0); return dt.getDate() - dt.getDay(); }
function nthSunday(year, monthIdx, n) { const dt = new Date(year, monthIdx, 1); return 1 + ((7 - dt.getDay()) % 7) + (n - 1) * 7; }
const yr = baseDate.getFullYear();
const bst = baseDate >= new Date(yr, 2, lastSunday(yr, 2)) && baseDate < new Date(yr, 9, lastSunday(yr, 9));
const edt = baseDate >= new Date(yr, 2, nthSunday(yr, 2, 2)) && baseDate < new Date(yr, 10, nthSunday(yr, 10, 1));
const sessions = [{ name: "東京", min: 540 }, { name: "ロンドン", min: bst ? 960 : 1020 }, { name: "NY", min: edt ? 1350 : 1410 }];
const mins = points.map((p) => { const q = p.time.split(":").map(Number); return q[0] * 60 + q[1]; });
function xForMin(m) {
if (points.length < 2 || m < mins[0] || m > mins[mins.length - 1]) return null;
for (let i = 0; i < mins.length - 1; i++) {
if (m >= mins[i] && m <= mins[i + 1]) {
const span = mins[i + 1] - mins[i];
const ratio = span === 0 ? 0 : (m - mins[i]) / span;
return x(i) + ratio * (x(i + 1) - x(i));
}
}
return null;
}
ctx.save();
ctx.strokeStyle = "rgba(255,255,255,0.38)";
ctx.fillStyle = "rgba(255,255,255,0.8)";
ctx.font = "10px sans-serif";
ctx.setLineDash([4, 4]);
sessions.forEach((ss) => {
const sx = xForMin(ss.min);
if (sx === null) return;
ctx.beginPath(); ctx.moveTo(sx, padT); ctx.lineTo(sx, padT + ih); ctx.stroke();
const tw = ctx.measureText(ss.name).width;
let tx = sx - tw / 2;
tx = Math.max(padL, Math.min(tx, W - padR - tw));
ctx.fillText(ss.name, tx, H - 20);
});
ctx.restore();
STRENGTH_ORDER.forEach((c) => {
ctx.strokeStyle = STRENGTH_COLORS[c];
ctx.lineWidth = 1.6;
ctx.beginPath();
points.forEach((p, i) => { const px = x(i), py = y(p.scores[c] || 0); if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); });
ctx.stroke();
});
})
.catch(() => { latestBox.textContent = "通貨強弱データは準備中です。"; });
}

// URLをコピー
const copyButton = document.getElementById("copyButton");
const siteUrl = document.getElementById("siteUrl");
if (copyButton && siteUrl) {
copyButton.addEventListener("click", async () => {
try {
await navigator.clipboard.writeText(siteUrl.textContent.trim());
copyButton.textContent = "コピーしました";
setTimeout(() => { copyButton.textContent = "URLをコピー";}, 2000);
} catch (e) {
copyButton.textContent = "コピーできませんでした";
}
});
}
