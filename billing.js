// 결제 어댑터. 화면(plans.js)은 이 파일의 purchase() 만 부릅니다.
//  - test  : 이 기기에서 요금제만 바꿔 보는 '테스트 결제'. 돈이 나가지 않음. tiers.config.js 의 testPurchase 가 true 일 때만 켤 수 있음.
//  - play  : Google Play 결제(정기결제). ※ 아직 연결 전 — 아래 TODO 순서대로 붙이면 됨.
import { TIERS_CONFIG as C } from "./tiers.config.js";
import { setEntitlement, clearEntitlement } from "./entitlement.js";

const LS_TEST = "sv-test-pay";
export const isApp = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
export const testAvailable = () => !!C.testPurchase;
export const testPayOn = () => testAvailable() && localStorage.getItem(LS_TEST) === "1";
export function setTestPay(on) { try { on && testAvailable() ? localStorage.setItem(LS_TEST, "1") : localStorage.removeItem(LS_TEST); } catch {} document.dispatchEvent(new CustomEvent("sv-plan-changed")); }
export const productId = (tier, period) => (C[tier] && C[tier].productIds && C[tier].productIds[period]) || null;

export class BillingNotReady extends Error { constructor() { super("결제는 아직 열리지 않았어요."); this.name = "BillingNotReady"; } }

/** 어댑터 규격: { id, purchase({tier, period, productId}) → {tier, period, source}, restore() → entitlement|null, cancel() } */
const testAdapter = {
  id: "test",
  async purchase({ tier, period }) { setEntitlement({ tier, period, source: "test" }); return { tier, period, source: "test" }; },
  async restore() { return null; },
  async cancel() { clearEntitlement(); },
};

// TODO(진짜 결제): 후보 플러그인 cordova-plugin-purchase (MIT, 구글 플레이 정기결제 지원, Capacitor에서 사용 가능).
//  1) Play Console에 정기결제 상품 4개를 productIds 와 같은 이름으로 만들기
//  2) 앱 시작 시 store.register 로 상품 등록 → store.initialize([Platform.GOOGLE_PLAY])
//  3) purchase(): store.get(productId).getOffer().order() → 승인되면 setEntitlement({tier, period, source:"play", until: 만료시각})
//  4) restore(): store.restorePurchases() 결과로 setEntitlement/clearEntitlement, 앱 시작 때마다 구독 상태 새로 확인
//  5) 서버(영수증 검증)가 생기면 until 을 서버 값으로 채우기
const playAdapter = {
  id: "play",
  async purchase() { throw new BillingNotReady(); },
  async restore() { throw new BillingNotReady(); },
  async cancel() { throw new BillingNotReady(); },
};

export const adapter = () => (testPayOn() ? testAdapter : playAdapter);
export const purchase = (tier, period) => adapter().purchase({ tier, period, productId: productId(tier, period) });
export const backToFree = () => adapter().cancel();
