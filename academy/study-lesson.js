(() => {
  "use strict";

  const route = new URLSearchParams(location.search);
  if (route.get("c") !== "workbox" || route.get("u") !== "u00h") return;

  const themeKey = "myway:lesson-theme";
  const html = document.documentElement;
  let theme = "light";
  try {
    if (localStorage.getItem(themeKey) === "dark") theme = "dark";
  } catch {
    // The theme can still be switched for this page when storage is blocked.
  }
  html.dataset.studyTheme = theme;

  function make(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function disclosure(className, label, ...content) {
    const details = make("details", className);
    details.append(make("summary", "", label), ...content);
    return details;
  }

  function link(label, target) {
    const anchor = make("a", "", label);
    anchor.href = "#" + target;
    return anchor;
  }

  function enhance(root) {
    const title = root.querySelector(":scope > h1");
    const sections = [...root.querySelectorAll(":scope > h2")];
    const firstPractice = sections[2];
    if (!title || !firstPractice) return;

    document.body.classList.add("study-lesson");
    const context = document.querySelector(".lesson-context");
    if (context) {
      const toggle = make("button", "study-theme-toggle");
      toggle.type = "button";
      function paintTheme() {
        html.dataset.studyTheme = theme;
        toggle.textContent = theme === "dark" ? "밝은 모드" : "어두운 모드";
        toggle.setAttribute("aria-label", toggle.textContent + " 켜기");
      }
      toggle.addEventListener("click", () => {
        theme = theme === "dark" ? "light" : "dark";
        paintTheme();
        try {
          localStorage.setItem(themeKey, theme);
        } catch {
          // Storage is optional.
        }
      });
      paintTheme();
      context.append(toggle);
    }

    root.classList.add("study-body");
    const intro = make("header", "study-intro");
    title.before(intro);
    while (intro.nextElementSibling && intro.nextElementSibling !== sections[0]) {
      intro.append(intro.nextElementSibling);
    }
    const resources = [...intro.querySelectorAll(":scope > blockquote")];
    const list = make("ol", "study-toc-list");
    sections.forEach((heading, index) => {
      heading.id ||= "study-section-" + (index + 1);
      const item = make("li");
      item.append(link(heading.textContent.replace(/^\d+\.\s*|^🎁\s*/u, ""), heading.id));
      list.append(item);
    });

    const actions = make("div", "study-actions");
    const start = link("실습 시작", firstPractice.id);
    start.classList.add("study-start");
    actions.append(start);
    const extras = make("div", "study-extras");
    extras.append(disclosure("study-toc", "이 차시 목차", list));
    if (resources.length) extras.append(disclosure("study-resources", "복습 자료와 강의 정보", ...resources));
    intro.append(actions, extras);

    const status = make("p", "study-copy-status");
    status.role = "status";
    intro.after(status);

    root.querySelectorAll("pre > code.language-prompt").forEach((code, index) => {
      const block = code.parentElement;
      const label = block.previousElementSibling;
      if (!label || label.tagName !== "P") return;

      const figure = make("figure", "study-prompt");
      const caption = make("figcaption", "study-prompt-cap");
      const text = make("span", "", label.textContent);
      text.id = "study-prompt-" + (index + 1);
      const copy = make("button", "study-copy", "복사");
      copy.type = "button";
      copy.setAttribute("aria-label", label.textContent + " 복사");
      const feedback = make("span", "study-local-feedback");
      copy.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(code.textContent);
          feedback.textContent = "복사됨";
          status.textContent = label.textContent + " 복사 완료";
        } catch {
          const selection = window.getSelection();
          const range = document.createRange();
          range.selectNodeContents(code);
          selection.removeAllRanges();
          selection.addRange(range);
          feedback.textContent = "선택된 문장을 직접 복사해 주세요.";
          status.textContent = feedback.textContent;
        }
      });
      caption.append(text, copy);
      figure.setAttribute("aria-labelledby", text.id);
      label.replaceWith(figure);
      figure.append(caption, block, feedback);
    });

    root.querySelectorAll(":scope > p > strong:only-child").forEach((label) => {
      const text = label.textContent.trim();
      const tone = text === "✅ 정상 결과" ? " success" : text === "🧭 막혔을 때" ? " help" : "";
      const heading = label.parentElement;
      const description = heading.nextElementSibling;
      if (!tone || heading.textContent.trim() !== text || description?.tagName !== "P") return;
      const callout = make("div", "study-outcome" + tone);
      heading.before(callout);
      callout.append(heading, description);
    });

    const tables = [...root.querySelectorAll(":scope > table")];
    const checkTable = new ResizeObserver((entries) => {
      for (const {target} of entries) target.tabIndex = target.scrollWidth > target.clientWidth ? 0 : -1;
    });
    tables.forEach((table, index) => {
      const wrap = make("div", "study-table");
      wrap.setAttribute("role", "region");
      wrap.setAttribute("aria-label", "강의 표 " + (index + 1));
      table.before(wrap);
      wrap.append(table);
      checkTable.observe(wrap);
    });

    const openSection = () => {
      const id = location.hash.slice(1);
      if (!/^study-section-\d+$/.test(id)) return;
      const heading = document.getElementById(id);
      if (!heading) return;
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
      heading.scrollIntoView();
    };
    window.addEventListener("hashchange", openSection);
    root.addEventListener("click", (event) => {
      if (/^#study-section-\d+$/.test(location.hash) && event.target.closest("a")?.hash === location.hash) openSection();
    });
    if (location.hash) requestAnimationFrame(openSection);
  }

  window.enhanceWorkboxReview = enhance;
})();
