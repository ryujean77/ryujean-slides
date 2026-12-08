"use strict";

const SPEAKERS = [
  { id: "lim", name: "임동구 박사", role: "식품공학박사 · Dr.Yim’s 체질라이프스타일 연구소 소장",
    focus: "사상체질과 자기이해, 리더십·소통, 체질 라이프스타일", group: "lead" },
  { id: "ryu", name: "유정근", role: "EGLS LAB 웰니스 총괄 디렉터 · Ryu JeongKun",
    focus: "생성형 AI 실무, 체질 라이프코칭, 웰니스", group: "lead" },
];

const SOURCES = {
  egls: "EGLS LAB",
  sasang: "사상체질허브",
  academy: "마이웨이 아카데미",
};
const ENDPOINT = "https://script.google.com/macros/s/AKfycbzDDA2h2UEuUvfR7rasX3P6jRYR0NMXb00ZKvLSTMrusI6BbTg7ibD0kP6yPEaFNb8/exec";
const form = document.querySelector("#booking");
const result = document.querySelector("#result");
const submit = form.querySelector("button[type=submit]");
const fallback = document.querySelector("#contact-fallback");
const page = new URL(location.href);
const source = page.searchParams.get("source");
const sourceName = Object.hasOwn(SOURCES, source) ? SOURCES[source] : "직접 방문";
const live = page.protocol === "https:" &&
  ((page.hostname === "ryujean77.github.io" && page.pathname.startsWith("/ryujean-slides/chejilhub/lectures/")) ||
   (page.hostname === "chejilhub.eglslab.com" && page.pathname.startsWith("/lectures/")) ||
   (page.hostname === "sasang.eglslab.com" && /^\/(hub|chejilhub)\/lectures\//.test(page.pathname)));

for (const speaker of SPEAKERS) {
  const list = document.querySelector(speaker.group === "lead" ? "#speaker-list" : "#partners");
  list.hidden = false;
  const card = document.createElement("article");
  card.id = `speaker-${speaker.id}`;
  const name = document.createElement("h3");
  const role = document.createElement("p");
  const focus = document.createElement("p");
  const choose = document.createElement("a");
  name.textContent = speaker.name;
  role.className = "speaker-role";
  role.textContent = speaker.role;
  focus.textContent = speaker.focus;
  choose.href = "#request";
  choose.dataset.speaker = speaker.id;
  choose.textContent = `${speaker.name} 강의 요청`;
  card.append(name, role, focus, choose);
  list.append(card);
  form.elements.speaker.append(new Option(speaker.name, speaker.id));
}

const preselected = page.searchParams.get("speaker");
if (SPEAKERS.some(speaker => speaker.id === preselected)) form.elements.speaker.value = preselected;
document.querySelectorAll("[data-speaker], [data-topic]").forEach(link => {
  link.addEventListener("click", () => {
    if (link.dataset.speaker) form.elements.speaker.value = link.dataset.speaker;
    if (link.dataset.topic) form.elements.topic.value = link.dataset.topic;
  });
});

function buildPayload() {
  const read = name => form.elements[name].value.trim();
  const selected = name => form.elements[name].selectedOptions[0].textContent;
  const ref = new URL(page.pathname, page.origin);
  if (Object.hasOwn(SOURCES, source)) ref.searchParams.set("source", source);
  return {
    type: "contact",
    name: read("name"),
    email: read("email"),
    phone: read("phone"),
    organization: read("organization"),
    topic: "강의·교육",
    website: read("website"),
    referer: ref.href,
    message: [
      "[강의 요청]",
      `유입 사이트: ${sourceName}`,
      `희망 강사: ${selected("speaker")}`,
      `강의 분야: ${selected("topic")}`,
      `희망 일시: ${read("schedule") || "미정"}`,
      `진행 방식: ${read("format")}`,
      `지역·장소: ${read("location") || "미정"}`,
      `강의 시간: ${read("duration") || "미정"}`,
      `참석 대상·예상 인원: ${read("audience") || "미정"}`,
      `예산 범위: ${read("budget") || "미정"}`,
      "개인정보 수집·이용 동의: 확인",
      "",
      read("message"),
    ].join("\n"),
  };
}

if (live) submit.disabled = false;
else document.querySelector("#preview").hidden = false;

form.addEventListener("submit", async event => {
  event.preventDefault();
  if (!live || submit.disabled || form.elements.website.value || !form.reportValidity()) return;
  const payload = buildPayload();
  for (const field of ["name", "organization", "message"]) {
    if (!form.elements[field].value.trim()) {
      result.textContent = "필수 항목에 내용을 입력해 주세요.";
      form.elements[field].focus();
      return;
    }
  }
  submit.disabled = true;
  fallback.hidden = true;
  result.textContent = "요청을 보내고 있습니다.";
  try {
    const response = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok || (await response.json()).status !== "success") {
      throw new Error("접수 결과를 확인할 수 없습니다.");
    }
    form.reset();
    result.textContent = "강의 요청이 접수되었습니다. 확인 후 회신드리겠습니다.";
  } catch {
    result.textContent = "접수 여부를 확인하지 못했습니다. 입력 내용은 남아 있습니다. 다시 보내기 전에 일반 문의로 접수 여부를 확인해 주세요.";
    fallback.hidden = false;
  } finally {
    submit.disabled = false;
  }
});
