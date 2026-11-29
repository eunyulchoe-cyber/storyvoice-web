// 요금제(free / adfree / pro)와 하루·월·다시 그리기 카운터. 이 기기(localStorage)에만 저장하는 임시 구조예요.
// 진짜 결제를 붙이면 billing.js 가 setEntitlement() 만 호출하면 됩니다(서버 확인이 생기면 until 도 채움).
import { TIERS_CONFIG as C } from "./tiers.config.js";

const LS_ENT = "sv-ent-v1", LS_USE = "sv-usage-v1";
const rd = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } };
const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const pad = (n) => String(n).padStart(2, "0");
const dayKey = () => { const t = new Date(); return t.getFullYear() + "-" + pad(t.getMonth() + 1) + "-" + pad(t.getDate()); };
const monthKey = () => dayKey().slice(0, 7);
const changed = () => document.dispatchEvent(new CustomEvent("sv-plan-changed"));

// ---------- 현재 요금제 ----------
export function getEntitlement() {
  const e = rd(LS_ENT);
  if (!e || (e.tier !== "adfree" && e.tier !== "pro")) return { tier: "free", period: null, source: null, until: null };
  if (e.until && Date.now() > e.until) return { tier: "free", period: null, source: null, until: null, expired: true };
  return { tier: e.tier, period: e.period === "year" ? "year" : "month", source: e.source || "unknown", until: e.until || null, since: e.since || null };
}
export const tier = () => getEntitlement().tier;
export const plan = (t = tier()) => C[t];
export const isPaid = () => tier() !== "free";
export const hasFeature = (f) => !!plan()[f];            // 'watermark' | 'pdf'
export const showWatermark = () => !!plan().watermark;

export function setEntitlement({ tier: t, period = "month", source = "test", until = null }) {
  if (t !== "adfree" && t !== "pro") return clearEntitlement();
  wr(LS_ENT, { tier: t, period, source, until, since: Date.now() });
  changed();
}
export function clearEntitlement() { try { localStorage.removeItem(LS_ENT); } catch {} changed(); }

// ---------- 카운터 (날짜·달이 바뀌면 자동으로 새로 시작) ----------
function usage() {
  let u = rd(LS_USE) || {};
  const d = dayKey(), m = monthKey();
  if (u.m !== m) u = { m, d, monthBooks: 0, dayBooks: 0, dayRerolls: 0, books: {}, ownBooks: 0 };
  else if (u.d !== d) { u.d = d; u.dayBooks = 0; u.dayRerolls = 0; }
  u.books = u.books || {};
  return u;
}
const save = (u) => { const ks = Object.keys(u.books); if (ks.length > 40) for (const k of ks.slice(0, ks.length - 40)) delete u.books[k]; wr(LS_USE, u); };

/** 유료 요금제에서 남은 권수 {day, month, ownBooks} (무료는 null) */
export function leftNow() {
  if (!isPaid()) return null;
  const p = plan(), u = usage();
  return { day: Math.max(0, p.booksPerDay - u.dayBooks), month: Math.max(0, p.booksPerMonth - u.monthBooks), usedDay: u.dayBooks, usedMonth: u.monthBooks, ownBooks: u.ownBooks };
}
export function rerollsLeft(bookId) {
  if (!isPaid()) return null;
  const p = plan(), u = usage();
  return { book: Math.max(0, p.rerollsPerBook - (u.books[bookId] || 0)), day: Math.max(0, p.rerollsPerDay - u.dayRerolls) };
}

/**
 * 새 책 한 권을 시작해도 되나? (유료 요금제용. 무료는 ads.js 가 맡음)
 * 반환 {ok:true, via:'tier'|'own'} 또는 {ok:false, blocked:'day'|'month'}
 * 한도를 넘어도 내 키가 연결돼 있으면(ownKeys) 계속 만들 수 있음(광고 없음, 한도에는 안 셈).
 */
export function startBook(ownKeys) {
  const p = plan(), u = usage();
  if (u.dayBooks < p.booksPerDay && u.monthBooks < p.booksPerMonth) { u.dayBooks++; u.monthBooks++; save(u); changed(); return { ok: true, via: "tier" }; }
  if (ownKeys) { u.ownBooks++; save(u); changed(); return { ok: true, via: "own" }; }
  return { ok: false, blocked: u.monthBooks >= p.booksPerMonth ? "month" : "day" };
}
export function refundBook(via) {
  if (via !== "tier") return;
  const u = usage(); u.dayBooks = Math.max(0, u.dayBooks - 1); u.monthBooks = Math.max(0, u.monthBooks - 1); save(u); changed();
}
/** 다시 그리기. 무료는 한도 없음. 유료는 책당·하루 한도. 반환 {ok, via} | {ok:false, blocked:'book'|'day'} */
export function startReroll(bookId, ownKeys) {
  if (!isPaid()) return { ok: true, via: "free" };
  const p = plan(), u = usage(), n = u.books[bookId] || 0;
  if (n < p.rerollsPerBook && u.dayRerolls < p.rerollsPerDay) { u.books[bookId] = n + 1; u.dayRerolls++; save(u); changed(); return { ok: true, via: "tier" }; }
  if (ownKeys) return { ok: true, via: "own" };
  return { ok: false, blocked: n >= p.rerollsPerBook ? "book" : "day" };
}
export function refundReroll(bookId, via) {
  if (via !== "tier") return;
  const u = usage(); if (u.books[bookId]) u.books[bookId]--; u.dayRerolls = Math.max(0, u.dayRerolls - 1); save(u); changed();
}
