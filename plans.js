// 요금제 화면(부모 PIN 뒤) · 한도 넘었을 때 안내 · 새 책/다시 그리기 관문
import { TIERS_CONFIG as C } from "./tiers.config.js";
import * as ent from "./entitlement.js";
import * as billing from "./billing.js";
import * as ads from "./ads.js";

const $ = (id) => document.getElementById(id);
const won = (n) => n.toLocaleString("ko-KR") + "원";
const isChild = () => document.body.classList.contains("child");
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
let H = { askPin: async () => true, hasOwnKeys: async () => false };
let period = "month";

export function initPlans(h) { H = { ...H, ...h }; }

// ============ 요금제 줄(그림책 만들기 카드 위) ============
export function refreshPlanBar() {
  const bar = $("planBar"); if (!bar) return;
  if (isChild()) { bar.hidden = true; return; }
  const t = ent.tier(), p = ent.plan(), line = $("adStatus");
  let html;
  if (t === "free") {
    if (ads.enabled()) {
      const n = ads.remaining();
      html = `무료 · 오늘 남은 그림책 <b id="adLeft">${n}</b>권` + (n > 0 ? "" : ads.canWatchMore() ? " · 광고를 보면 한 권 더" : " · 내일 다시 채워져요");
    } else html = "무료 · 웹 버전은 광고가 없고 하루 한도도 두지 않아요";
  } else {
    const l = ent.leftNow();
    html = `${esc(p.name)} · 오늘 <b>${l.day}</b>/${p.booksPerDay}권 · 이번 달 <b>${l.month}</b>/${p.booksPerMonth}권 남음`;
  }
  line.innerHTML = html; line.className = "plan-line" + (t === "free" && ads.enabled() && ads.remaining() === 0 ? " zero" : "");
  bar.dataset.tier = t; bar.hidden = false;
}

// ============ 요금제 화면 ============
const BULLETS = {
  free: () => [
    "내 무료 키(Hugging Face·Groq)로 그려요",
    billing.isApp() ? `하루 ${C.free.booksPerDay}권 · 부모 모드에서 광고를 보면 ${C.free.booksPerRewardedAd}권 더 (하루 최대 ${C.free.rewardedAdsPerDay}번)`
      : `웹 버전은 광고가 없어서 하루 권수 한도도 두지 않아요 (앱: 하루 ${C.free.booksPerDay}권, 광고로 +${C.free.booksPerRewardedAd}권)`,
    "짧은 영상 한쪽에 작은 ‘" + C.watermarkText + "’ 표시",
    "다시 그리기는 내 키 사용량 안에서",
  ],
  adfree: () => [
    "광고가 나오지 않아요",
    `하루 ${C.adfree.booksPerDay}권 · 이번 달 ${C.adfree.booksPerMonth}권`,
    `다시 그리기 책당 ${C.adfree.rerollsPerBook}번 · 하루 ${C.adfree.rerollsPerDay}번`,
    "영상에 표시가 들어가지 않아요",
    "한도를 넘으면 내 키로 이어서 만들거나, 내일·다음 달에 다시 채워져요 (광고 없이)",
  ],
  pro: () => [
    "광고가 나오지 않아요",
    `하루 ${C.pro.booksPerDay}권 · 이번 달 ${C.pro.booksPerMonth}권`,
    `다시 그리기 책당 ${C.pro.rerollsPerBook}번 · 하루 ${C.pro.rerollsPerDay}번`,
    "영상에 표시 없음 + 그림책 PDF로 저장",
    "한도를 넘으면 내 키로 이어서 만들거나, 내일·다음 달에 다시 채워져요 (광고 없이)",
  ],
};
const TAGLINE = { free: "내 키로 시작해요", adfree: "광고 없이, 토큰 연결 없이 편하게", pro: "더 넉넉하게 만들고, 오래 간직해요" };

function priceHtml(id) {
  const pr = C[id].price;
  if (id === "free") return `<span class="pl-won">0원</span>`;
  if (period === "month") return `<span class="pl-won">${won(pr.month)}</span><span class="pl-per"> / 월</span>`;
  const save = pr.month * 12 - pr.year;
  return `<span class="pl-won">${won(pr.year)}</span><span class="pl-per"> / 년</span><span class="pl-save">1년에 ${won(save)} 아껴요 · 월 약 ${won(Math.round(pr.year / 12))}</span>`;
}
function ctaHtml(id, cur, test) {
  if (id === cur) return `<button class="ghost" disabled>사용 중</button>`;
  if (!test) return `<button class="ghost" disabled>결제는 준비 중이에요</button>`;
  return id === "free"
    ? `<button class="ghost" data-plan="free">무료로 되돌리기 (${billing.isApp() ? "테스트" : "데모"})</button>`
    : `<button class="primary" data-plan="${id}">${billing.isApp() ? "테스트 결제" : "데모 결제"}로 선택</button>`;
}

export function renderPlans() {
  const e = ent.getEntitlement(), cur = e.tier, test = billing.testPayOn();
  // 현재 상태
  const now = $("plansNow");
  if (cur === "free") now.innerHTML = `<b>지금 요금제 · 무료</b><span>${ads.enabled() ? `오늘 남은 그림책 ${ads.remaining()}권` : "웹 버전: 광고도 하루 한도도 없어요"}</span>`;
  else {
    const l = ent.leftNow(), p = ent.plan();
    now.innerHTML = `<b>지금 요금제 · ${esc(p.name)}${e.period === "year" ? " (연)" : " (월)"}</b><span>오늘 ${l.day}권 남음 (하루 ${p.booksPerDay}권) · 이번 달 ${l.month}권 남음 (월 ${p.booksPerMonth}권)</span>` +
      (e.source === "test" ? `<span class="pl-test">${billing.isApp() ? "테스트 결제" : "데모 결제"}로 켠 요금제 · 실제 결제 아님</span>` : "");
  }
  // 월/연
  for (const b of document.querySelectorAll("#plansPer button")) b.setAttribute("aria-pressed", String(b.dataset.per === period));
  // 카드
  $("planCards").innerHTML = C.order.map((id) => {
    const p = C[id];
    return `<article class="plan-card${id === cur ? " cur" : ""}${id === "pro" ? " pro" : ""}" data-id="${id}" aria-label="${esc(p.name)} 요금제">
      <header><h4>${esc(p.name)}</h4>${id === cur ? '<span class="pl-badge">사용 중</span>' : ""}</header>
      <p class="pl-tag">${esc(TAGLINE[id])}</p>
      <p class="pl-price">${priceHtml(id)}</p>
      <ul>${BULLETS[id]().map((b) => `<li>${esc(b)}</li>`).join("")}${(p.comingSoon || []).map((b) => `<li class="soon">${esc(b)} <span class="pl-soon">준비 중</span></li>`).join("")}</ul>
      ${ctaHtml(id, cur, test)}
    </article>`;
  }).join("");
  // 테스트 결제 스위치
  const sw = $("testPayRow"); sw.hidden = !billing.testAvailable();
  $("testPaySw").checked = test;
  $("testPayLabel").textContent = billing.isApp() ? "테스트 결제 (실제 결제 아님)" : "데모 결제 (실제 결제 아님)";
  $("plansNote").hidden = !test;
  $("plansNote").textContent = "테스트 알림: 토큰 없이 운영자가 대신 그려 주는 기능은 아직 연결 전이에요. 지금 버전에서는 광고 제거·Pro도 저장된 내 키나 무료 Hugging Face 사용량으로 그려요.";
  refreshPlanBar();
}

export async function openPlans(needPin = true) {
  if (isChild()) return;
  if (needPin && !(await H.askPin())) return;
  $("plansMsg").textContent = ""; renderPlans();
  const d = $("dlgPlans"); if (!d.open) { d.showModal(); if (document.activeElement) document.activeElement.blur(); }
}
$("planOpen").onclick = () => openPlans(true);
$("parentPlans").onclick = () => { $("dlgParent").close(); openPlans(false); };   // 부모 설정은 이미 PIN을 거침
$("plansClose").onclick = () => $("dlgPlans").close();
$("adPlans").onclick = () => { $("dlgAd").close(); openPlans(true); };
$("plansPer").onclick = (e) => { const b = e.target.closest("button[data-per]"); if (!b) return; period = b.dataset.per; renderPlans(); };
$("testPaySw").onchange = (e) => { billing.setTestPay(e.target.checked); renderPlans(); };
$("planCards").onclick = async (e) => {
  const b = e.target.closest("button[data-plan]"); if (!b || isChild()) return;
  const id = b.dataset.plan;
  try {
    if (id === "free") { await billing.backToFree(); $("plansMsg").textContent = "무료 요금제로 되돌렸어요."; }
    else { await billing.purchase(id, period); $("plansMsg").textContent = `${C[id].name} 요금제를 ${billing.isApp() ? "테스트로" : "데모로"} 켰어요. 실제 결제는 일어나지 않았어요.`; }
  } catch (err) { $("plansMsg").textContent = err.message || "결제를 진행하지 못했어요."; }
  renderPlans();
};
for (const ev of ["sv-plan-changed", "sv-mode"]) document.addEventListener(ev, () => { refreshPlanBar(); if ($("dlgPlans").open) renderPlans(); });
document.addEventListener("visibilitychange", () => { if (!document.hidden) refreshPlanBar(); });
setInterval(refreshPlanBar, 60_000);
ads.ready.then(refreshPlanBar);
refreshPlanBar();
window.svPlans = { open: openPlans, refresh: refreshPlanBar };
document.addEventListener("sv-open-plans", () => openPlans(true));

// ============ 한도 넘었을 때 안내(광고는 절대 나오지 않음) ============
function showCap(kind, blocked) {
  return new Promise((resolve) => {
    const p = ent.plan(), d = $("dlgCap");
    const T = {
      "book:day": ["오늘 만들 수 있는 책을 다 만들었어요", `${p.name} 요금제는 하루 ${p.booksPerDay}권까지예요. 내일 다시 채워져요.`],
      "book:month": [`이번 달 ${p.booksPerMonth}권을 다 만들었어요`, `${p.name} 요금제는 한 달 ${p.booksPerMonth}권까지예요. 다음 달 1일에 다시 채워져요.`],
      "reroll:book": ["이 책의 다시 그리기를 다 썼어요", `책 한 권에 ${p.rerollsPerBook}번까지예요. 새 책을 만들면 다시 쓸 수 있어요.`],
      "reroll:day": ["오늘 다시 그리기를 다 썼어요", `하루 ${p.rerollsPerDay}번까지예요. 내일 다시 채워져요.`],
    }[kind + ":" + blocked];
    $("capTitle").textContent = T[0]; $("capBody").textContent = T[1];
    let done = false; const fin = () => { if (done) return; done = true; d.onclose = null; if (d.open) d.close(); resolve(); };
    $("capClose").onclick = fin; d.onclose = fin;
    $("capKeys").onclick = () => { fin(); $("btnParent").click(); };
    $("capPlans").onclick = () => { fin(); openPlans(true); };
    d.showModal();
  });
}

// ============ 관문: 새 책 / 다시 그리기 ============
/** 반환 {ok, via}. via 는 실패 시 되돌릴 때 쓰는 표시 */
export async function beginNewBook() {
  if (ent.isPaid()) {
    if (isChild()) return { ok: false };
    const r = ent.startBook(await H.hasOwnKeys());
    if (r.ok) return r;
    await showCap("book", r.blocked); return { ok: false };
  }
  const ok = await ads.beforeNewBook();      // 무료: 앱에서만 하루 한도 + 보상형 광고(웹은 그냥 통과)
  return { ok, via: "free" };
}
export function refundNewBook(via) { if (via === "free") ads.refundBook(); else ent.refundBook(via); }
export async function beginReroll(bookId) {
  if (!ent.isPaid()) return { ok: true, via: "free" };
  if (isChild()) return { ok: false };
  const r = ent.startReroll(bookId, await H.hasOwnKeys());
  if (r.ok) return r;
  await showCap("reroll", r.blocked); return { ok: false };
}
export const refundReroll = (bookId, via) => ent.refundReroll(bookId, via);
