// 부모 전용 '보상형 광고' — 오늘의 무료 그림책을 다 썼을 때, 부모가 직접 고르면 광고 1편을 보고 오늘 한 권 더 만들 수 있어요.
// 요금제: 광고 제거·Pro 는 광고가 아예 없음(entitlement.js). 한도 숫자는 tiers.config.js 의 free 항목.
// 원칙: ① 아이 화면(child 모드)에서는 절대 광고를 불러오거나 보여 주지 않음 ② 앱(APK)에서만 동작, 웹(PWA)은 광고도 한도도 없음
//       ③ 어린이용 설정(child-directed, G 등급, 비맞춤)으로만 요청 ④ 광고 ID·한도는 android-app/ads.config.json 한 곳에서 관리
import { TIERS_CONFIG as T } from "./tiers.config.js";
import { isPaid } from "./entitlement.js";
const $ = (id) => document.getElementById(id);
const isApp = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
const LS = "sv-ads-v1";            // 하루 카운터 {d, used, bonus, ads}
const LS_REMOVED = "sv-ads-removed"; // 나중에 '광고 제거' 구매가 켤 스위치("1")
let cfg = null, sdkReady = false;

const plugin = (n) => { const C = window.Capacitor; return (C && C.Plugins && C.Plugins[n]) || (C && C.registerPlugin ? C.registerPlugin(n) : null); };
const isChild = () => document.body.classList.contains("child");
const today = () => { const t = new Date(); return t.getFullYear() + "-" + String(t.getMonth() + 1).padStart(2, "0") + "-" + String(t.getDate()).padStart(2, "0"); };

// ---------- 광고 제거 훅: 유료 요금제(광고 제거·Pro)이거나 예전 스위치가 켜져 있으면 광고 끝 ----------
const legacyRemoved = () => { try { return localStorage.getItem(LS_REMOVED) === "1"; } catch { return false; } };
export const adsRemoved = () => legacyRemoved() || isPaid();
export function setAdsRemoved(v) { try { v ? localStorage.setItem(LS_REMOVED, "1") : localStorage.removeItem(LS_REMOVED); } catch {} refreshStatus(); }

// ---------- 설정 읽기(앱에서만 ads-config.js 가 있음) ----------
export const ready = (async () => {
  if (!isApp) return false;
  try { cfg = (await import("./ads-config.js")).ADS_CONFIG; } catch { cfg = null; }
  refreshStatus();
  return !!cfg;
})();
// 광고·한도 기능이 켜져 있는가? (웹, 설정 없음, 광고 제거 구매자는 꺼짐 → 한도 없이 예전처럼 동작)
export const enabled = () => !!(isApp && cfg && !adsRemoved());

// ---------- 하루 카운터 ----------
function load() {
  let s; try { s = JSON.parse(localStorage.getItem(LS) || "null"); } catch { s = null; }
  if (!s || s.d !== today()) s = { d: today(), used: 0, bonus: 0, ads: 0 };   // 날짜가 바뀌면 새로 시작
  return s;
}
const save = (s) => { try { localStorage.setItem(LS, JSON.stringify(s)); } catch {} };
export function remaining() { if (!cfg) return Infinity; const s = load(); return Math.max(0, T.free.booksPerDay + s.bonus - s.used); }
export const canWatchMore = () => !!cfg && load().ads < T.free.rewardedAdsPerDay;

// 화면 갱신은 plans.js 의 요금제 줄이 맡음(이벤트만 알림)
export function refreshStatus() { document.dispatchEvent(new CustomEvent("sv-plan-changed")); }
setInterval(refreshStatus, 60_000);
document.addEventListener("sv-mode", refreshStatus);
document.addEventListener("visibilitychange", () => { if (!document.hidden) refreshStatus(); });

// ---------- 새 책을 만들기 직전에 부르는 관문 ----------
// true: 계속 진행해도 됨(한 권 사용 처리됨) / false: 멈춤(부모가 광고를 안 보거나 못 봄)
export async function beforeNewBook() {
  await ready;
  if (!enabled()) return true;
  if (isChild()) return false;                 // 안전장치: 아이 화면에서는 어떤 경우에도 진행·광고 없음
  if (remaining() > 0) { const s = load(); s.used++; save(s); refreshStatus(); return true; }
  const got = await offer();
  if (!got) return false;
  const s = load(); s.used++; save(s); refreshStatus();   // 방금 받은 보너스 1권을 바로 사용
  return true;
}
// 그림 그리기가 시작도 못 하고 실패했을 때 한 권을 돌려줌
export function refundBook() { if (!enabled()) return; const s = load(); s.used = Math.max(0, s.used - 1); save(s); refreshStatus(); }

// ---------- 부모 전용 안내 창 ----------
function offer() {
  return new Promise((resolve) => {
    const dlg = $("dlgAd"); if (!dlg || isChild()) return resolve(false);
    const more = canWatchMore();
    $("adTitle").textContent = more ? "오늘 무료 그림책을 다 만들었어요" : "오늘은 여기까지예요";
    $("adBody").textContent = more
      ? `광고를 한 번 보면 오늘 그림책을 ${T.free.booksPerRewardedAd}권 더 만들 수 있어요. 내일은 무료 ${T.free.booksPerDay}권이 다시 채워져요.`
      : `오늘은 광고로 늘릴 수 있는 만큼 다 만들었어요. 내일 무료 ${T.free.booksPerDay}권이 다시 채워져요.`;
    $("adTest").hidden = !cfg.testMode;
    $("adErr").hidden = true; $("adWatch").hidden = !more; $("adWatch").disabled = false;
    $("adLater").textContent = more ? "나중에" : "닫기";
    let done = false;
    const finish = (v) => { if (done) return; done = true; $("adWatch").onclick = null; $("adLater").onclick = null; dlg.onclose = null; if (dlg.open) dlg.close(); resolve(v); };
    $("adLater").onclick = () => finish(false);
    dlg.oncancel = () => finish(false);
    dlg.onclose = () => finish(false);
    $("adWatch").onclick = async () => {
      $("adWatch").disabled = true; $("adLater").disabled = true; $("adErr").hidden = true;
      $("adWatch").textContent = "광고를 불러오는 중…";
      const r = await watch();
      $("adLater").disabled = false; $("adWatch").textContent = "광고 보고 한 권 더";
      if (r.ok) { const s = load(); s.bonus += T.free.booksPerRewardedAd; s.ads++; save(s); refreshStatus(); finish(true); }
      else { $("adErr").textContent = r.msg; $("adErr").hidden = false; $("adWatch").disabled = false; $("adWatch").textContent = "다시 시도"; }
    };
    $("adWatch").textContent = "광고 보고 한 권 더";
    dlg.showModal();
  });
}

// ---------- 광고 보기 (Capacitor AdMob) ----------
const withTimeout = (p, ms, msg) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(msg)), ms))]);
async function watch() {
  const A = plugin("AdMob");
  if (isChild()) return { ok: false, msg: "아이 화면에서는 광고를 볼 수 없어요." };
  if (adsRemoved()) return { ok: false, msg: "이 요금제에서는 광고를 보여 드리지 않아요." };
  if (!A) return { ok: false, msg: "이 기기에서는 광고를 쓸 수 없어요." };
  const handles = [];
  try {
    if (!sdkReady) {
      await withTimeout(A.initialize({
        initializeForTesting: !!cfg.testMode,
        tagForChildDirectedTreatment: !!cfg.childDirected,
        tagForUnderAgeOfConsent: !!cfg.underAgeOfConsent,
        maxAdContentRating: cfg.maxAdContentRating,
      }), 15000, "init");
      sdkReady = true;
    }
    let rewarded = false, settle;
    const outcome = new Promise((r) => { settle = r; });
    handles.push(await A.addListener("onRewardedVideoAdReward", () => { rewarded = true; }));
    handles.push(await A.addListener("onRewardedVideoAdDismissed", () => setTimeout(() => settle(rewarded), 400)));
    handles.push(await A.addListener("onRewardedVideoAdFailedToShow", () => settle(false)));
    await withTimeout(A.prepareRewardVideoAd({ adId: cfg.rewardedAdUnitId, isTesting: !!cfg.testMode, npa: !!cfg.nonPersonalizedOnly }), 20000, "load");
    if (isChild()) return { ok: false, msg: "아이 화면에서는 광고를 볼 수 없어요." };
    A.showRewardVideoAd().then(() => { rewarded = true; settle(true); }).catch(() => settle(rewarded));
    const ok = await outcome;
    return ok ? { ok: true } : { ok: false, msg: "광고를 끝까지 보면 한 권이 늘어나요. 다시 시도해 주세요." };
  } catch (e) {
    return { ok: false, msg: "지금은 광고를 불러올 수 없어요. 인터넷을 확인하고 잠시 뒤 다시 해 보세요." };
  } finally { handles.forEach((h) => { try { h.remove(); } catch {} }); }
}

window.svAds = { enabled, remaining, adsRemoved, setAdsRemoved, refreshStatus, canWatchMore };
