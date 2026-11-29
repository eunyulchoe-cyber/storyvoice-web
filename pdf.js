// Pro: 그림책을 PDF로 (표지 + 장면 그림 + 글). jsPDF(MIT, vendor/)는 처음 쓸 때만 불러옴.
// 글자는 한글 글꼴을 PDF에 넣지 않고 쪽 전체를 그림으로 만들어 넣어요(한글이 어떤 기기에서도 똑같이 보임. 대신 글자 선택은 안 됨).
const PW = 1240, PH = 1754;            // A5 세로 약 210dpi
const FONT = `"Gowun Dodum","Pretendard Variable",Pretendard,"Noto Sans KR","Malgun Gothic",sans-serif`;
const TFONT = `"Jua","Gowun Dodum","Pretendard Variable",Pretendard,"Noto Sans KR",sans-serif`;

let jsPdfP = null;
export function loadJsPdf() {
  if (window.jspdf && window.jspdf.jsPDF) return Promise.resolve(window.jspdf.jsPDF);
  if (!jsPdfP) jsPdfP = new Promise((res, rej) => {
    const s = document.createElement("script"); s.src = "vendor/jspdf.umd.min.js";
    s.onload = () => (window.jspdf && window.jspdf.jsPDF ? res(window.jspdf.jsPDF) : rej(new Error("PDF 도구를 불러오지 못했어요.")));
    s.onerror = () => { jsPdfP = null; rej(new Error("PDF 도구를 불러오지 못했어요.")); };
    document.head.append(s);
  });
  return jsPdfP;
}

function wrap(g, text, maxW) {
  const out = []; let line = "";
  for (const ch of String(text || "")) {
    if (ch === "\n") { out.push(line); line = ""; continue; }
    if (g.measureText(line + ch).width > maxW && line) {
      // 단어 중간에서 끊기지 않게 마지막 공백에서 줄바꿈 시도
      const sp = line.lastIndexOf(" ");
      if (sp > line.length * 0.5 && ch !== " ") { out.push(line.slice(0, sp)); line = line.slice(sp + 1) + ch; } else { out.push(line); line = ch === " " ? "" : ch; }
    } else line += ch;
  }
  if (line) out.push(line);
  return out;
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
async function fontsReady() { try { await Promise.race([Promise.all([document.fonts.load(`40px "Gowun Dodum"`), document.fonts.load(`40px "Jua"`)]), new Promise((r) => setTimeout(r, 1500))]); } catch {} }
const bmp = (b) => (b ? createImageBitmap(b).catch(() => null) : Promise.resolve(null));
function paper(g) { g.fillStyle = "#FFF8EE"; g.fillRect(0, 0, PW, PH); g.fillStyle = "rgba(242,181,68,.16)"; g.beginPath(); g.ellipse(PW * 0.9, PH * 0.06, 340, 260, 0, 0, 7); g.fill(); g.fillStyle = "rgba(232,120,90,.10)"; g.beginPath(); g.ellipse(PW * 0.08, PH * 0.96, 380, 260, 0, 0, 7); g.fill(); }
function frame(g, im, x, y, s) {
  g.save(); g.shadowColor = "rgba(80,50,30,.22)"; g.shadowBlur = 36; g.shadowOffsetY = 12; g.fillStyle = "#fff"; rr(g, x - 16, y - 16, s + 32, s + 32, 44); g.fill(); g.restore();
  g.save(); rr(g, x, y, s, s, 32); g.clip();
  if (im) g.drawImage(im, x, y, s, s); else { g.fillStyle = "#eee"; g.fillRect(x, y, s, s); }
  g.restore();
}

/** @returns {Promise<{blob: Blob, pages: number}>} */
export async function makeBookPdf(book) {
  const JsPDF = await loadJsPdf(); await fontsReady();
  const c = document.createElement("canvas"); c.width = PW; c.height = PH; const g = c.getContext("2d");
  const doc = new JsPDF({ unit: "mm", format: "a5", orientation: "portrait", compress: true });
  doc.setProperties({ title: book.title || "그림책", creator: "StoryVoice" });
  const add = (first) => { if (!first) doc.addPage("a5", "portrait"); doc.addImage(c.toDataURL("image/jpeg", 0.9), "JPEG", 0, 0, 148, 210, undefined, "FAST"); };

  // 표지
  paper(g);
  const ref = await bmp(book.character && book.character.ref); const first = await bmp(book.scenes[0] && book.scenes[0].image);
  frame(g, ref || first, (PW - 760) / 2, 250, 760);
  g.fillStyle = "#3B2F2A"; g.textAlign = "center"; g.textBaseline = "alphabetic";
  let fs = 92; g.font = `${fs}px ${TFONT}`; while (fs > 44 && g.measureText(book.title || "").width > PW - 220) { fs -= 4; g.font = `${fs}px ${TFONT}`; }
  const tl = wrap(g, book.title || "우리 그림책", PW - 220).slice(0, 3);
  tl.forEach((l, k) => g.fillText(l, PW / 2, 1230 + k * (fs + 14)));
  g.font = `34px ${FONT}`; g.fillStyle = "#7A6458";
  g.fillText(new Date(book.createdAt || Date.now()).toLocaleDateString("ko-KR", { year: "numeric", month: "long", day: "numeric" }) + " · 엄마 아빠 목소리로 만든 그림책", PW / 2, PH - 120);
  add(true);

  // 장면 쪽: 그림 + 글
  const n = book.scenes.length;
  for (let i = 0; i < n; i++) {
    const s = book.scenes[i]; paper(g);
    frame(g, await bmp(s.image), 120, 140, PW - 240);
    g.fillStyle = "#3B2F2A"; g.textAlign = "center"; g.textBaseline = "top"; g.font = `54px ${FONT}`;
    const lines = wrap(g, s.ko, PW - 280).slice(0, 5), lh = 80;
    lines.forEach((l, k) => g.fillText(l, PW / 2, 140 + (PW - 240) + 110 + k * lh));
    g.font = `32px ${FONT}`; g.fillStyle = "#7A6458"; g.textBaseline = "alphabetic"; g.fillText(`${i + 1} / ${n}`, PW / 2, PH - 90);
    add(false);
  }
  return { blob: doc.output("blob"), pages: doc.getNumberOfPages() };
}
