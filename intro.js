// StoryVoice 인트로 컨트롤러 (일반 스크립트: 첫 화면 그리기 전에 바로 실행)
// 첫 실행은 길게(~2.9초), 이후는 짧게(~1.5초). 화면을 톡 누르면 건너뜀. 움직임 줄이기 설정이면 정지 화면.
(function () {
  var KEY = "sv-intro-seen";
  var rm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var cur = null;

  function splashBg() {
    // 안드로이드 시작 화면은 '시스템' 낮/밤 설정을 따르고 앱은 시간(19~6시)을 따름 → 시작 화면 색에서 앱 색으로 부드럽게 넘김
    var isApp = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
    if (!isApp || !window.matchMedia) return "";
    return matchMedia("(prefers-color-scheme: dark)").matches ? "#1E2240" : "#FFF8EE";
  }

  function play(opts) {
    opts = opts || {};
    var tpl = document.getElementById("introTpl");
    if (!tpl || cur) return;
    var seen = !opts.full && !!localStorage.getItem(KEY);
    var el = tpl.content.firstElementChild.cloneNode(true);
    var sb = splashBg(); if (sb && !opts.replay) el.style.setProperty("--sb", sb);
    if (seen) el.classList.add("short");
    document.body.prepend(el); cur = el;
    var done = false;
    function end() {
      if (done) return; done = true;
      try { localStorage.setItem(KEY, "1"); } catch (e) {}
      document.body.classList.add("ready");           // 홈 화면 등장 애니메이션 시작
      el.classList.add("out");
      setTimeout(function () {
        el.remove(); cur = null; window.__svIntroDone = true;
        document.dispatchEvent(new CustomEvent("sv-intro-done", { detail: { replay: !!opts.replay } }));
      }, rm ? 0 : (seen ? 220 : 420));
    }
    el.addEventListener("pointerdown", end);
    el.addEventListener("keydown", end);
    setTimeout(end, rm ? 900 : (seen ? 1500 : 2900));
    // 안드로이드: 첫 장면이 그려진 뒤 시작 화면을 걷어 냄(흰 화면 깜빡임 방지)
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      try { if (window.SVNative && window.SVNative.ready) window.SVNative.ready(); } catch (e) {}
    }); });
  }

  window.svIntro = { play: play };
  if (!document.body) document.addEventListener("DOMContentLoaded", function () { play(); }); else play();
})();
