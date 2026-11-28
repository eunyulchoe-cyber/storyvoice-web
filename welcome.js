// 인사말 · 처음 안내(3장) · 인트로/안내 다시 보기 · '새 동화' 버튼
import { applyChild, openViewer } from "./book.js";
import { SAMPLE_ID, hydrateSampleImages } from "./sample.js";

const $ = (id) => document.getElementById(id);
const ONB_KEY = "sv-onb-v1";
const rm = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- 시간대별 인사말 ----------
const SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="#E8A21E" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="12" r="4.2" fill="#F2B544"/><path d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M5.5 18.5l1.4-1.4M17.1 6.9l1.4-1.4"/></svg>';
const DUSK = '<svg viewBox="0 0 24 24" fill="none" stroke="#E8785A" stroke-width="1.9" stroke-linecap="round"><path d="M6.5 16a5.5 5.5 0 0 1 11 0z" fill="#F4A582"/><path d="M12 6.5v2M4.6 10l1.5 1M19.4 10l-1.5 1M2.5 16h19M5 19.5h14"/></svg>';
const MOON = '<svg viewBox="0 0 24 24"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" fill="#F6E7B0" stroke="#E5CF86" stroke-width="1.2"/></svg>';
function greetingFor(h) {
  if (h >= 5 && h < 11) return [SUN, "좋은 아침이에요", "오늘은 어떤 이야기로 하루를 열어 볼까요?"];
  if (h >= 11 && h < 17) return [SUN, "안녕하세요, 반가워요", "아이에게 들려주고 싶은 이야기가 있나요?"];
  if (h >= 17 && h < 21) return [DUSK, "오늘 하루도 수고했어요", "잠들기 전, 목소리로 이야기를 남겨 볼까요?"];
  return [MOON, "오늘 밤도 포근하게", "읽어 준 이야기는 그림책 속에 오래 남아요."];
}
function greet() {
  const child = document.body.classList.contains("child");
  const [ic, t, sub] = child ? [greetingFor(new Date().getHours())[0], "오늘은 어떤 이야기를 볼까요?", "엄마 아빠 목소리로 읽어 주는 그림책이에요."] : greetingFor(new Date().getHours());
  $("greetIc").innerHTML = ic; $("greetTitle").textContent = t; $("greetSub").textContent = sub;
}
hydrateSampleImages();
greet();
document.addEventListener("sv-mode", greet);
setInterval(greet, 60_000);

// ---------- 새 동화 시작(녹음 카드로 이동) ----------
function startStory() {
  const card = $("recCard"); if (!card) return;
  card.scrollIntoView({ behavior: rm() ? "auto" : "smooth", block: "start" });
  card.classList.remove("flash"); void card.offsetWidth; card.classList.add("flash");
  const b = $("btnRec"); b.classList.remove("nudge"); void b.offsetWidth; b.classList.add("nudge");
  setTimeout(() => { card.classList.remove("flash"); b.classList.remove("nudge"); }, 2600);
}
$("newStory").onclick = startStory;
document.addEventListener("sv-start-story", startStory);

// ---------- 처음 안내 ----------
const onb = $("onb"), track = $("onbTrack");
let idx = 0, replayMode = false;
const who = () => (document.querySelector('input[name="who"]:checked') || {}).value || "parent";
function label() {
  if (idx < 2) { $("onbNext").textContent = "다음"; $("onbSkip").textContent = "건너뛰기"; return; }
  $("onbSkip").textContent = replayMode ? "닫기" : "나중에";
  $("onbNext").textContent = replayMode ? "알겠어요" : who() === "child" ? "샘플 그림책 보러 가기" : "첫 동화 시작하기";
}
function setIdx(i) {
  idx = i; $("onbStep").textContent = `${i + 1} / 3`;
  [...document.querySelectorAll(".onb-dots i")].forEach((d, k) => d.classList.toggle("on", k === i));
  label();
}
function showOnb(replay = false) {
  replayMode = replay; onb.hidden = false; document.body.classList.add("noscroll");
  track.scrollLeft = 0; setIdx(0);
  document.querySelector('input[name="who"][value="parent"]').checked = true;
  $("onbNext").focus({ preventScroll: true });
}
function closeOnb() { onb.hidden = true; document.body.classList.remove("noscroll"); try { localStorage.setItem(ONB_KEY, "1"); } catch {} }
track.addEventListener("scroll", () => {
  clearTimeout(track._t);
  track._t = setTimeout(() => { const i = Math.round(track.scrollLeft / track.clientWidth); if (i !== idx) setIdx(i); }, 60);
});
$("onbNext").onclick = async () => {
  if (idx < 2) { track.scrollTo({ left: (idx + 1) * track.clientWidth, behavior: rm() ? "auto" : "smooth" }); if (rm()) setIdx(idx + 1); return; }
  const choice = who(), wasReplay = replayMode;
  closeOnb();
  if (wasReplay) return;
  if (choice === "child") { applyChild(true); window.scrollTo(0, 0); await openViewer(SAMPLE_ID); }
  else setTimeout(startStory, 150);
};
$("onbSkip").onclick = () => closeOnb();
for (const r of document.querySelectorAll('input[name="who"]')) r.addEventListener("change", label);
document.addEventListener("keydown", (e) => {
  if (onb.hidden) return;
  if (e.key === "Escape") closeOnb();
  else if (e.key === "ArrowRight" && idx < 2) track.scrollTo({ left: (idx + 1) * track.clientWidth, behavior: "smooth" });
  else if (e.key === "ArrowLeft" && idx > 0) track.scrollTo({ left: (idx - 1) * track.clientWidth, behavior: "smooth" });
});

// 인트로가 끝나면 처음 한 번만 안내를 보여 줌
function afterIntro() { if (!localStorage.getItem(ONB_KEY)) showOnb(false); }
if (window.__svIntroDone) afterIntro();
document.addEventListener("sv-intro-done", (e) => { if (!e.detail.replay) afterIntro(); });

// ---------- 부모 설정에서 다시 보기 ----------
$("replayOnb").onclick = () => { $("dlgParent").close(); showOnb(true); };
$("replayIntro").onclick = () => { $("dlgParent").close(); window.svIntro && window.svIntro.play({ full: true, replay: true }); };

window.__svWelcome = { showOnb, greet, startStory };
