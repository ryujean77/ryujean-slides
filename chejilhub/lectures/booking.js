"use strict";

const SPEAKERS = [
  { id: "lim", name: "임동구 박사", role: "식품공학박사 · Dr.Yim’s 체질라이프스타일 연구소 소장",
    focus: "사상체질과 자기이해, 리더십·소통, 체질 라이프스타일", group: "lead", profile: "../people/dr-yim.html", photo: "../assets/hero/yim-v2.jpg",
    career: ["브라질 UNICAMP 식품공학박사 · 성균관대학교 대학원 미생물 석사", "『에이트 진』 저자 · 미다스북스 2020", "강의 1,000회 이상 (2020년 저자 소개 기준)", "2012–2022 삼성전자 반도체사업부 힐링·소통 강의", "체질오페라 해설(더블 캐스트) · 세종문화회관 2016, 예술의전당 2021", "(사)힐링산업협회 고문"] },
  { id: "ryu", name: "유정근", role: "EGLS LAB 웰니스 총괄 디렉터 · Ryu JeongKun",
    focus: "생성형 AI 실무, 체질 라이프코칭, 웰니스", group: "lead", profile: "../people/ryu-jeongkun.html", photo: "../assets/hero/ryu.jpg",
    career: ["EGLSLAB 소장 · 한국체질라이프진흥원 이사장", "2011년 MTN 「고수비책」 재무관리 강의 · 2013년부터 사상체질", "출강 80여 기관 · 700회 이상 · 누적 35,000명 이상", "사상체질 설문 기계학습 국제 논문 공저 · IJERPH 2022", "체질오페라 해설(더블 캐스트) · 세종문화회관 2016, 예술의전당 2021", "가천대학교 대학원 식품영양학 석사수료 · 원광디지털대학교 한방미용예술학과 졸업", "제이제이에듀케이션 대표강사 · EDS인재개발협동조합 교육이사", "아로마테라피스트(ICAA) · 정보처리기사 · ESG전문가 1급"] },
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

const categories = new Map(LECTURE_CATEGORIES.map(category => [category.id, category]));
const topicSelect = form.elements.topic;
const programSelect = form.elements.program;
const catalog = document.querySelector("#topic-catalog");
const query = document.querySelector("#topic-query");
const topicResults = document.querySelector("#topic-results");
const searchable = value => value.toLocaleLowerCase("ko").replace(/[^\p{L}\p{N}]/gu, "");

function syncPrograms() {
  const category = categories.get(topicSelect.value);
  const placeholder = topicSelect.value === "other" ? "희망 주제를 요청사항에 적어 주세요"
    : category ? "세부 주제 선택 (선택)" : "분야를 먼저 선택해 주세요";
  programSelect.replaceChildren(new Option(placeholder, ""));
  programSelect.disabled = !category;
  for (const topic of category?.topics || []) {
    programSelect.append(new Option(topic.title, topic.title));
  }
}

const topicCards = LECTURE_CATEGORIES.map(category => {
  topicSelect.add(new Option(category.title, category.id), topicSelect.options.length - 1);
  const card = document.createElement("details");
  const summary = document.createElement("summary");
  const title = document.createElement("span");
  const description = document.createElement("span");
  const list = document.createElement("ul");
  title.className = "topic-title";
  title.textContent = category.title;
  description.className = "topic-description";
  description.textContent = category.description;
  summary.append(title, description);
  card.append(summary, list);
  const rows = category.topics.map(topic => {
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.href = "#request";
    link.textContent = topic.title;
    link.dataset.topic = category.id;
    link.dataset.program = topic.title;
    item.append(link);
    if (topic.partner) {
      const note = document.createElement("span");
      note.className = "topic-partner";
      note.textContent = "연계 문의";
      item.append(note);
    }
    list.append(item);
    return { item, matchText: searchable(topic.title) };
  });
  catalog.append(card);
  return { card, matchText: searchable(category.title + category.description), rows };
});

query.addEventListener("input", () => {
  const term = searchable(query.value);
  let count = 0;
  for (const { card, matchText, rows } of topicCards) {
    const groupMatches = matchText.includes(term);
    let matches = 0;
    for (const { item, matchText: topicText } of rows) {
      item.hidden = !groupMatches && !topicText.includes(term);
      if (!item.hidden) matches++;
    }
    card.hidden = matches === 0;
    card.open = Boolean(term) && matches > 0;
    count += matches;
  }
  topicResults.textContent = term ? (count ? `검색 결과 ${count}개` : "해당하는 주제가 없습니다.") : "";
});
topicSelect.addEventListener("change", syncPrograms);
syncPrograms();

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
  const career = document.createElement("ul");
  career.className = "speaker-career";
  for (const line of speaker.career || []) {
    const item = document.createElement("li");
    item.textContent = line;
    career.append(item);
  }
  const profile = document.createElement("a");
  profile.className = "speaker-profile";
  profile.href = speaker.profile;
  profile.textContent = "이력과 자료 자세히 보기";
  const photo = document.createElement("img");
  photo.src = speaker.photo; photo.alt = speaker.name; photo.width = 240; photo.height = 300; photo.loading = "lazy";
  card.append(photo, name, role, focus, career, profile, choose);
  list.append(card);
  form.elements.speaker.append(new Option(speaker.name, speaker.id));
}

const preselected = page.searchParams.get("speaker");
if (SPEAKERS.some(speaker => speaker.id === preselected)) form.elements.speaker.value = preselected;
document.querySelectorAll("[data-speaker], [data-topic]").forEach(link => {
  link.addEventListener("click", () => {
    if (link.dataset.speaker) form.elements.speaker.value = link.dataset.speaker;
    if (link.dataset.topic) {
      topicSelect.value = link.dataset.topic;
      syncPrograms();
      programSelect.value = link.dataset.program || "";
    }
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
      `세부 주제: ${read("program") || "미정"}`,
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
    syncPrograms();
    result.textContent = "강의 요청이 접수되었습니다. 확인 후 회신드리겠습니다.";
  } catch {
    result.textContent = "접수 여부를 확인하지 못했습니다. 입력 내용은 남아 있습니다. 다시 보내기 전에 일반 문의로 접수 여부를 확인해 주세요.";
    fallback.hidden = false;
  } finally {
    submit.disabled = false;
  }
});
