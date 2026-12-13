(() => {
  "use strict";

  const themeKey = "myway:lesson-theme";
  const html = document.documentElement;
  let theme = "light";
  try {
    if (localStorage.getItem(themeKey) === "dark") theme = "dark";
  } catch {
    // The theme can still be switched for this page when storage is blocked.
  }
  // Leave login and error screens in the default site theme.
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

  function enhance(root, course, unit) {
    const title = root.querySelector(":scope > h1");
    if (!title || root.querySelector(".lock-box, .soon-box") || root.classList.contains("study-body")) return;
    const review = /특강.*(예습|복습)|복습노트/.test(unit.title) || /특강 (예습|복습)/.test(title.textContent);
    const outline = [...root.querySelectorAll(":scope > h2")];
    const nested = !outline.length || (review && outline.length <= 3);
    const sections = nested ? [...root.querySelectorAll(":scope > h2, :scope > h3")] : outline;
    const find = pattern => sections.find(h => pattern.test(h.textContent.trim()));
    const sheet = find(/실습지/);
    const practice = find(/^(따라 하기|따라 해 보기|가상 예시로 직접 해 보기|직접 해 보기|실습 시작)/);
    const check = find(/오늘의 확인|완료 확인|실전 체크리스트|혼자 다시 해 보기/);
    const interactive = sheet || root.querySelector('input[type="checkbox"]');
    root.dataset.lessonKind = review ? "review" : interactive ? "practice" : "reading";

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
    while (sections.length && intro.nextElementSibling && intro.nextElementSibling !== sections[0]) {
      intro.append(intro.nextElementSibling);
    }
    if (!sections.length) intro.append(title);
    const resources = [...intro.querySelectorAll(":scope > blockquote")].filter(
      block => block.querySelector("a") || /강의 일자|담당 강사/.test(block.textContent)
    );
    const list = make("ol", "study-toc-list");
    sections.forEach((heading, index) => {
      heading.id ||= "study-section-" + (index + 1);
      const item = make("li");
      if (heading.tagName === "H3") item.className = "study-subsection";
      item.append(link(heading.textContent.replace(/^\d+\.\s*|^🎁\s*/u, ""), heading.id));
      list.append(item);
    });

    const actions = make("div", "study-actions");
    function action(label, heading) {
      if (!heading) return;
      const button = link(label, heading.id);
      button.classList.add("study-start");
      actions.append(button);
    }
    if (review) {
      action("핵심 요약 읽기", find(/핵심|요약/) || sections[0]);
      if (outline.length > 3) action("실습 시작", practice || outline[2]);
      action("실전 체크리스트", check);
    } else {
      if (root.dataset.lessonKind === "reading") action("본문 읽기", sections[0]);
      if (practice && practice !== sections[0]) action("따라 하기", practice);
      else if (root.dataset.lessonKind === "practice") action("본문 읽기", sections[0]);
      if (sheet && sheet !== sections[0]) action("실습지 작성", sheet);
      if (check && check !== sheet && check !== sections[0]) action("오늘의 확인", check);
    }
    if (course.id === "workbox" && unit.id === "u01") {
      sheet?.after(make("p", "study-guide", "첫 여섯 줄에 샘플 A~F를, 마지막 줄에 내 자료의 종류를 적으세요. 이름이나 실제 파일 내용은 적지 마세요."));
    }
    const extras = make("div", "study-extras");
    if (sections.length) extras.append(disclosure("study-toc", "이 차시 목차", list));
    if (resources.length) extras.append(disclosure("study-resources", review ? "복습 자료와 강의 정보" : "강의 자료", ...resources));
    intro.append(actions, extras);

    const status = make("p", "study-copy-status");
    status.role = "status";
    intro.after(status);

    // Only offer copying for explicit prompt blocks and dedicated task sections.
    const promptLabel = /^(?:복사용 (?:요청문|주문서)|복습 요청문|복사 ·)/;
    const prompts = new Map();
    for (const heading of outline) {
      if (!/^(AI에게 건네는 말|AI에게 물어보기|복사용 요청서|복사용 주문서)/.test(heading.textContent.trim())) continue;
      for (let el = heading.nextElementSibling; el && el.tagName !== "H2"; el = el.nextElementSibling) {
        if (el.matches("pre") && el.querySelector("code.language-text, code:not([class])")) {
          prompts.set(el, el.querySelector("code"));
        } else if (el.matches("blockquote") && !el.querySelector("a, strong, img, table") && !/어디에 입력|입력하나요/.test(el.textContent)) {
          prompts.set(el, el);
        }
      }
    }
    root.querySelectorAll("pre > code.language-text").forEach(code => {
      const prev = code.parentElement.previousElementSibling;
      if (promptLabel.test(prev?.textContent.trim() || "")) prompts.set(code.parentElement, code);
    });
    root.querySelectorAll("pre > code.language-prompt").forEach(code => prompts.set(code.parentElement, code));
    let index = 0;
    prompts.forEach((code, block) => {
      const prev = block.previousElementSibling;
      const label = prev?.tagName === "P" && (code.matches(".language-prompt") || promptLabel.test(prev.textContent.trim())) && !prev.querySelector("a, img, input") ? prev : null;
      const captionText = label?.textContent || "AI 요청문 " + (index + 1);
      const figure = make("figure", "study-prompt");
      const caption = make("figcaption", "study-prompt-cap");
      const text = make("span", "", captionText);
      text.id = "study-prompt-" + (++index);
      const copy = make("button", "study-copy", "복사");
      copy.type = "button";
      copy.setAttribute("aria-label", captionText + " 복사");
      const feedback = make("span", "study-local-feedback");
      copy.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(code.textContent);
          feedback.textContent = "복사됨";
          status.textContent = captionText + " 복사 완료";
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
      block.before(figure);
      label?.remove();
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
      let heading = table.previousElementSibling;
      while (heading && heading.tagName !== "H2") heading = heading.previousElementSibling;
      if (heading && /실습지/.test(heading.textContent) && table.tBodies.length && table.querySelector("tbody td:empty")) {
        wrap.classList.add("study-sheet");
        const headers = [...table.querySelectorAll("thead th")];
        for (const row of table.tBodies[0].rows) {
          for (const cell of row.cells) cell.dataset.label = headers[cell.cellIndex]?.textContent || "";
        }
      }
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

  window.enhanceStudyLesson = enhance;
})();
