/* 마이웨이 아카데미 공통 내비게이션 */
(function () {
  "use strict";

  // 예전 주소(github.io)로 들어오면 새 주소로 옮긴다. 비회원 진도(이 브라우저 저장분)는 따라가지 않고, 회원 기록은 계정에서 다시 받는다.
  if (location.hostname === "ryujean77.github.io") {
    location.replace("https://academy.eglslab.com/" + location.pathname.replace(/^.*\/academy\//, "") + location.search + location.hash);
    return;
  }

  const header = document.querySelector(".site-head");
  if (!header) return;
  const page = document.body.dataset.page;
  const links = [
    ["courses", "강의", "index.html#courses"],
    ["roadmaps", "로드맵", "roadmaps.html"],
    ["challenges", "챌린지", "challenges.html"],
    ["community", "커뮤니티", "course.html?c=computer-basics#community"],
    ["my", "내 학습", "my.html"],
    ["glossary", "용어 사전", "glossary.html"],
    ["lecture-request", "강의 요청", "https://chejilhub.eglslab.com/lectures/?source=academy"],
    ["org", "기관 교육", "org.html"],
    ["membership", "유료회원 신청", "login.html#membership"],
    ["account", "로그인", "login.html"],
  ];
  // 방문 통계: Cloudflare Web Analytics (쿠키 없음). 토큰은 공개값. 로그인·관리 화면엔 넣지 않는다.
  const CF_BEACON = "ada7b76de3dd4a30a081f2cbbf22053f";
  if (CF_BEACON && page !== "account" && page !== "admin") {
    const s = document.createElement("script");
    s.defer = true; s.src = "https://static.cloudflareinsights.com/beacon.min.js";
    s.dataset.cfBeacon = JSON.stringify({ token: CF_BEACON });
    document.head.appendChild(s);
  }
  // 회원 로그인 모듈은 모든 화면에서 한 번만 불러온다
  if (!document.querySelector('script[src="auth.js"]')) {
    const s = document.createElement("script");
    s.type = "module"; s.src = "auth.js";
    document.head.appendChild(s);
  }
  document.addEventListener("mw-auth", (e) => {
    const a = header.querySelector('[data-nav="account"]');
    if (a) a.textContent = e.detail.user ? "내 계정" : "로그인";
  });
  header.innerHTML = `<div class="wrap nav-wrap">
    <a class="brand" href="index.html" aria-label="마이웨이 아카데미 홈">
      <svg width="26" height="30" viewBox="0 0 26 30" aria-hidden="true"><path d="M2 29V13a11 11 0 0 1 22 0v16" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M8 29V16a5 5 0 0 1 10 0v13" fill="var(--gold)"/></svg>
      <span>마이웨이 아카데미</span>
    </a>
    <button class="nav-toggle" type="button" aria-controls="site-menu" aria-expanded="false">메뉴</button>
    <nav class="site-nav" id="site-menu" aria-label="주 메뉴">${links.map(([key, label, href]) => `<a data-nav="${key}" href="${href}">${label}</a>`).join("")}</nav>
  </div>${page === "lesson" ? '<div class="wrap lesson-context"><p class="crumb" id="crumb"></p><p class="prog"><span id="prog-bar"></span><span class="num" id="prog-text"></span></p></div>' : ""}`;

  const menu = header.querySelector("#site-menu");
  const toggle = header.querySelector(".nav-toggle");
  function closeMenu() {
    toggle.setAttribute("aria-expanded", "false");
    menu.classList.remove("open");
  }
  toggle.addEventListener("click", () => {
    const open = toggle.getAttribute("aria-expanded") !== "true";
    toggle.setAttribute("aria-expanded", String(open));
    menu.classList.toggle("open", open);
  });
  menu.addEventListener("click", (event) => { if (event.target.closest("a")) closeMenu(); });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
      closeMenu(); toggle.focus();
    }
  });
  document.addEventListener("click", (event) => { if (!header.contains(event.target)) closeMenu(); });

  function markCurrent(panelId) {
    const active = page === "roadmaps" || page === "challenges" || page === "glossary" || page === "org" ? page
      : page === "account" || page === "admin" ? "account"
      : page === "my" || page === "certificate" ? "my"
      : page === "course" && (panelId === "tab-community" || (!panelId && location.hash === "#community")) ? "community" : "courses";
    menu.querySelectorAll("a").forEach((link) => {
      if (link.dataset.nav === active) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
  }
  markCurrent();
  addEventListener("hashchange", () => markCurrent());
  document.addEventListener("academy:course-tab", (event) => markCurrent(event.detail && event.detail.panelId));

  fetch("catalog.json", { cache: "no-cache" }).then((response) => {
    if (!response.ok) throw new Error("catalog unavailable");
    return response.json();
  }).then((catalog) => {
    let mostRecent = { id: "computer-basics", lastAt: 0 };
    for (const course of catalog.courses || []) {
      try {
        const saved = JSON.parse(localStorage.getItem("myway:" + course.id) || "{}");
        const lastAt = Number(saved && saved.lastAt) || 0;
        if (lastAt > mostRecent.lastAt) mostRecent = { id: course.id, lastAt };
      } catch (_) { /* 저장 차단 또는 손상: 기본 강의 사용 */ }
    }
    menu.querySelector('[data-nav="community"]').href = `course.html?c=${encodeURIComponent(mostRecent.id)}#community`;
  }).catch(() => { /* 목록을 읽지 못하면 기본 강의 링크 유지 */ });
})();

/* egls-family:start lms */
(function () {
  "use strict";
  // EGLS LAB 패밀리 사이트 버튼 줄: 모든 페이지 푸터에 붙인다 (현재 사이트는 뺀다)
  var SITES = [{"name": "EGLS LAB", "url": "https://eglslab.com/", "desc": "AI·AX 교육과 사상체질 웰니스를 잇는 연구소", "host": ""}, {"name": "사상체질 아카데미", "url": "https://scc.eglslab.com/", "desc": "3분 체질 판별, 체질 맞춤 30일 루틴부터 체질 건강 큐레이터·마스터 과정까지", "host": "scc.eglslab.com"}, {"name": "OILLAB 아카데미", "url": "https://oillab.eglslab.com/", "desc": "에센셜 오일 안전 희석·생활 케어부터 12노트 클래스 운영·AI SNS 자동화까지", "host": "oillab.eglslab.com"}, {"name": "마이웨이 아카데미", "url": "https://academy.eglslab.com/", "desc": "AI 앞 다섯 개의 문부터 업무 자동화까지, 회원 가입 후 듣는 무료 수업과 유료 과정", "host": "academy.eglslab.com"}, {"name": "사상체질 마스터 허브", "url": "https://sasang.eglslab.com/hub/", "desc": "사상체질 원리·과학·포트폴리오와 국내외 협업 기록", "host": ""}, {"name": "11문항 사상체질 자가설문", "url": "https://sasang.eglslab.com/test/", "desc": "무료 자가설문으로 내 체질 경향과 음식·운동·학습 가이드 확인", "host": ""}, {"name": "EGLS 체질 칼럼", "url": "https://eglslab.com/notes/", "desc": "『동의수세보원』 원전과 현장 자료로 정리한 체질 정보 칼럼", "host": ""}];
  function mount() {
    if (document.querySelector(".egls-family")) return;
    var foot = document.querySelector(".site-foot");
    if (!foot) { foot = document.createElement("footer"); foot.className = "site-foot"; document.body.appendChild(foot); }
    var host = location.hostname;
    var nav = document.createElement("nav");
    nav.className = "egls-family wrap";
    nav.setAttribute("aria-label", "EGLS LAB 패밀리 사이트");
    var title = document.createElement("p");
    title.className = "egls-family__title";
    title.textContent = "EGLS LAB 패밀리 사이트";
    nav.appendChild(title);
    var row = document.createElement("div");
    row.className = "egls-family__links";
    SITES.forEach(function (s) {
      if (s.host && s.host === host) return;
      var a = document.createElement("a");
      a.className = "egls-family__btn";
      a.href = s.url;
      a.textContent = s.name;
      a.title = s.desc;
      row.appendChild(a);
    });
    nav.appendChild(row);
    foot.appendChild(nav);
    if (!document.getElementById("egls-family-css")) {
      var st = document.createElement("style");
      st.id = "egls-family-css";
      st.textContent = ".egls-family{margin-top:18px;padding-top:16px;border-top:1px solid rgba(127,127,127,.25)}" +
        ".egls-family__title{margin:0 0 10px;font-size:.8rem;letter-spacing:.08em;opacity:.75}" +
        ".egls-family__links{display:flex;flex-wrap:wrap;gap:8px}" +
        ".egls-family__btn{display:inline-flex;align-items:center;min-height:40px;padding:0 16px;border:1px solid currentColor;" +
        "border-radius:999px;font-size:.88rem;font-weight:600;text-decoration:none;color:inherit;opacity:.9;transition:opacity .2s,background .2s}" +
        ".egls-family__btn:hover,.egls-family__btn:focus-visible{opacity:1;background:rgba(127,127,127,.12)}" +
        ".egls-family__btn::after{content:'\\2197';margin-left:8px;font-size:.8em}";
      document.head.appendChild(st);
    }
  }
  // nav.js 의 renderFooter 가 innerHTML 로 푸터를 다시 쓰므로 그 뒤에 붙인다
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { setTimeout(mount, 0); });
  else setTimeout(mount, 0);
})();
/* egls-family:end lms */
