/* 회원 관리: 목록·검색·등급 변경. 회원이 입력한 값(이름 등)은 textContent 로만 넣는다(HTML 해석 금지). */
import { daysRemaining, isIsoDate, sixMonthsFrom, todayInSeoul } from "./membership-dates.js?v=20261208expiry";

const $ = (s) => document.querySelector(s);
const msg = (t, bad) => { const m = $("#adm-msg"); m.textContent = t; m.classList.toggle("bad", !!bad); };
let users = [];
let editing = null;
let saving = false;

// 수신 동의는 2년마다 재확인 (정보통신망법)
const stale = (u) => u.marketing && u.marketing_at && Date.now() - Date.parse(u.marketing_at) > 2 * 365 * 864e5;

// CSV: 엑셀에서 수식으로 실행되지 않게 = + - @ 로 시작하는 칸은 ' 를 붙인다
function csvCell(v) {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
function exportCsv(onlyMarketing) {
  const list = users.filter((u) => !onlyMarketing || (u.marketing && !stale(u)));
  const head = ["이메일", "이름", "등급", "소식동의", "동의일", "완료수업", "학습분", "과목별완료", "마지막학습", "가입일", "마지막접속"];
  const rows = list.map((u) => [u.email, u.name, u.tier, u.marketing ? "Y" : "N", u.marketing_at, u.done, u.minutes, u.courses, u.last_study, u.created_at, u.last_seen]);
  const csv = "﻿" + [head, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  a.download = `academy_members_${onlyMarketing ? "marketing_" : ""}${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  msg(`${list.length}명을 내보냈습니다. 파일에 개인정보가 있으니 쓰고 나면 지워 주세요.`);
}

function cell(tr, text) { const td = document.createElement("td"); td.textContent = text ?? ""; tr.appendChild(td); return td; }

function expiryCell(tr, user, today) {
  if (user.tier !== "paid") return cell(tr, "—");
  if (!Object.hasOwn(user, "paidUntil")) return cell(tr, "확인할 수 없음");
  if (user.paidUntil === null) return cell(tr, "만료 없음");
  if (!isIsoDate(user.paidUntil)) return cell(tr, "날짜 확인 필요");
  const days = daysRemaining(user.paidUntil, today);
  const status = days < 0 ? "만료" : days === 0 ? "0일 남음 (오늘 만료)" : `${days}일 남음`;
  const td = cell(tr, `${user.paidUntil} · ${status}`);
  td.className = "adm-expiry-cell";
  td.classList.toggle("adm-expiry-soon", days >= 0 && days <= 30);
}

function draw(focusUid) {
  const q = $("#adm-q").value.trim().toLowerCase();
  const list = users.filter((u) => !q || [u.email, u.name, u.uid].some((v) => String(v || "").toLowerCase().includes(q)));
  $("#adm-count").textContent = `${list.length}명 / 전체 ${users.length}명 · 유료 ${users.filter((u) => u.tier === "paid").length}명`;
  const body = $("#adm-rows");
  body.replaceChildren();
  const today = todayInSeoul();
  let focus = null;
  for (const u of list) {
    const tr = document.createElement("tr");
    cell(tr, u.email); cell(tr, u.name);
    cell(tr, u.tier === "paid" ? "유료" : "무료").className = u.tier === "paid" ? "tier-paid-cell" : "";
    expiryCell(tr, u, today);
    cell(tr, u.marketing ? `동의 ${(u.marketing_at || "").slice(0, 10)}${stale(u) ? " · 재확인 필요" : ""}` : "—");
    cell(tr, `${u.done || 0}개`).title = u.courses || "";
    cell(tr, `${u.minutes || 0}분`);
    cell(tr, (u.last_study || u.last_seen || "").slice(0, 16).replace("T", " "));
    cell(tr, (u.created_at || "").slice(0, 10));
    const code = document.createElement("code"); code.textContent = u.uid; cell(tr, "").appendChild(code);
    const actions = cell(tr, "");
    const edit = document.createElement("button");
    edit.type = "button"; edit.className = "btn small";
    edit.textContent = u.tier === "paid" ? "이용 기간 변경" : "유료로 올리기";
    edit.setAttribute("aria-label", `${u.email} ${edit.textContent}`);
    edit.disabled = !Object.hasOwn(u, "paidUntil");
    edit.addEventListener("click", () => openExpiry(u));
    actions.appendChild(edit);
    if (u.uid === focusUid) focus = edit;
    if (u.tier === "paid") {
      const free = document.createElement("button");
      free.type = "button"; free.className = "btn ghost small";
      free.textContent = "무료로 내리기";
      free.setAttribute("aria-label", `${u.email} ${free.textContent}`);
      free.disabled = edit.disabled;
      free.addEventListener("click", () => setTier(u, "free", null, free));
      actions.appendChild(free);
    }
    body.appendChild(tr);
  }
  if (focusUid) (focus || $("#adm-q")).focus();
}

function syncExpiryInput() {
  const date = $("#adm-expiry-date");
  date.disabled = $("#adm-expiry-legacy").checked;
  date.required = !date.disabled;
}

function openExpiry(user) {
  if (saving) return;
  editing = user;
  $("#adm-expiry-member").textContent = user.email;
  $("#adm-expiry-msg").textContent = "";
  $("#adm-expiry-legacy").checked = user.tier === "paid" && user.paidUntil === null;
  $("#adm-expiry-date").value = isIsoDate(user.paidUntil) ? user.paidUntil : sixMonthsFrom();
  syncExpiryInput();
  $("#adm-expiry-editor").hidden = false;
  $($("#adm-expiry-legacy").checked ? "#adm-expiry-legacy" : "#adm-expiry-date").focus();
}

function closeExpiry() {
  editing = null;
  $("#adm-expiry-editor").hidden = true;
}

async function load(a) {
  const r = await a.api("/admin/users");
  if (r.status === 403) return msg("관리자 계정(구글 로그인)이 아닙니다.", true);
  if (!r.ok) return msg("목록을 불러오지 못했습니다.", true);
  users = (await r.json()).users;
  $("#adm-expiry-unavailable").hidden = users.every((u) => Object.hasOwn(u, "paidUntil"));
  msg("");
  $("#adm-tools").hidden = false;
  draw();
}

async function setTier(u, tier, paidUntil, btn) {
  if (saving) return;
  saving = true;
  btn.disabled = true;
  const editorSave = tier === "paid";
  if (editorSave) {
    $("#adm-expiry-date").disabled = true;
    $("#adm-expiry-legacy").disabled = true;
    $("#adm-expiry-cancel").disabled = true;
    $("#adm-expiry-msg").textContent = "";
  }
  try {
    const r = await window.mwAuth.api("/admin/tier", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ uid: u.uid, tier, paidUntil }) });
    if (!r.ok) throw new Error(r.status);
    const saved = await r.json();
    if (saved.tier !== tier || saved.paidUntil !== paidUntil) throw new Error("기간 저장 확인 실패");
    u.tier = saved.tier;
    u.paidUntil = saved.paidUntil;
    if (editing === u) closeExpiry();
    msg(tier === "paid"
      ? `${u.email}의 유료 이용 기간을 저장했습니다. (${paidUntil ? paidUntil + "까지" : "만료 없음"})`
      : `${u.email}을 무료 회원으로 바꿨습니다.`);
    draw(editing ? null : u.uid);
  } catch (e) {
    const error = "저장을 확인하지 못했습니다. 다시 시도하기 전에 목록을 새로고침해 주세요.";
    if (editorSave) $("#adm-expiry-msg").textContent = error;
    else msg(error, true);
  } finally {
    saving = false;
    btn.disabled = false;
    if (editorSave) {
      $("#adm-expiry-legacy").disabled = false;
      $("#adm-expiry-cancel").disabled = false;
      syncExpiryInput();
    }
  }
}

/* 복습 쿠폰: 과목 하나를 정해진 일수만큼 여는 코드. 코드는 서버가 난수로 만든다. */
async function loadCoupons(a) {
  const r = await a.api("/admin/coupons");
  if (!r.ok) return;
  const body = $("#cp-rows");
  body.replaceChildren();
  for (const c of (await r.json()).coupons) {
    const tr = document.createElement("tr");
    const code = document.createElement("code"); code.textContent = c.code; cell(tr, "").appendChild(code);
    cell(tr, c.course); cell(tr, `${c.days}일`); cell(tr, `${c.used} / ${c.max_uses}명`);
    const late = c.redeem_by && Date.parse(c.redeem_by) < Date.now();
    cell(tr, `${(c.redeem_by || "").slice(0, 10)}${late ? " · 마감" : ""}`); cell(tr, c.memo); cell(tr, (c.created_at || "").slice(0, 10));
    body.appendChild(tr);
  }
}

async function setupCoupons(a) {
  try {
    const cat = await (await fetch("catalog.json", { cache: "no-cache" })).json();
    $("#cp-course").replaceChildren(...cat.courses.filter((c) => c.tier === "paid").map((c) => { const o = document.createElement("option"); o.value = c.id; o.textContent = `${c.code} · ${c.id}`; return o; }));
  } catch (e) { /* 과목 목록을 못 읽으면 만들기만 막힌다 */ }
  $("#cp-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = e.submitter; btn.disabled = true;
    try {
      const r = await a.api("/admin/coupons", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        course: $("#cp-course").value, days: +$("#cp-days").value, max_uses: +$("#cp-max").value, redeem_days: +$("#cp-redeem").value, memo: $("#cp-memo").value.trim() }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      const p = $("#cp-new"); p.hidden = false;
      p.textContent = `새 쿠폰 ${j.code} — ${j.course} ${j.days}일 열람, ${j.max_uses}명, ${j.redeem_by.slice(0, 10)}까지 사용. 수강생에게 이 코드와 "회원 가입 → 내 계정 → 쿠폰 코드 입력"을 안내하세요.`;
      loadCoupons(a);
    } catch (err) { msg("쿠폰을 만들지 못했습니다: " + (err.message || ""), true); }
    finally { btn.disabled = false; }
  });
  loadCoupons(a);
}

async function main() {
  const a = window.mwAuth;
  if (!a || a.disabled) return msg("회원 기능이 아직 켜지지 않았습니다.", true);
  const user = await a.ready;
  if (!user) { location.replace("login.html?next=admin.html"); return; }
  $("#c4-pilot-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    const button = event.submitter;
    const status = $("#c4-pilot-status");
    if (form.action === "cancel" && !window.confirm("이 주문에 연결된 C4 수강권을 종료하시겠어요?")) return;
    button.disabled = true;
    try {
      const r = await a.api("/admin/c4-pilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ uid: form.uid.trim(), orderId: form.orderId.trim(), action: form.action }),
      });
      const result = await r.json();
      if (!r.ok) throw new Error(result.error || "수강권 처리에 실패했습니다.");
      const date = (value) => new Date(value).toLocaleString("ko-KR", { timeZone: "Asia/Seoul" });
      if (form.action === "view") {
        const reads = result.reads.map(({ unit, opened_at }) => `${Number(unit.slice(1))}강 ${date(opened_at)}`).join(" · ");
        status.textContent = `시작 ${date(result.starts_at)}. ${result.cancelled_at ? "종료 " + date(result.cancelled_at) : "만료 " + date(result.expires_at)}. ${reads || "유료 강의 열람 요청 기록이 없습니다."}`;
      } else {
        status.textContent = form.action === "grant"
          ? `C4 수강권을 확인했습니다. 시작 ${date(result.starts_at)} · 만료 ${date(result.expires_at)}`
          : "해당 주문의 C4 수강권이 종료됐습니다.";
      }
    } catch (error) {
      status.textContent = error.message;
    } finally {
      button.disabled = false;
    }
  });
  $("#adm-q").addEventListener("input", () => draw());
  $("#adm-expiry-legacy").addEventListener("change", syncExpiryInput);
  $("#adm-expiry-cancel").addEventListener("click", () => {
    if (saving) return;
    const uid = editing.uid;
    closeExpiry();
    draw(uid);
  });
  $("#adm-expiry-form").addEventListener("submit", (e) => {
    e.preventDefault();
    if (!editing || saving) return;
    const date = $("#adm-expiry-date");
    const paidUntil = $("#adm-expiry-legacy").checked ? null : date.value;
    if (paidUntil !== null && !isIsoDate(paidUntil)) {
      $("#adm-expiry-msg").textContent = "올바른 만료일을 입력해 주세요.";
      date.focus();
      return;
    }
    setTier(editing, "paid", paidUntil, $("#adm-expiry-save"));
  });
  $("#csv-all").addEventListener("click", () => exportCsv(false));
  $("#csv-mkt").addEventListener("click", () => exportCsv(true));
  load(a);
  setupCoupons(a);
}

if (window.mwAuth) main(); else document.addEventListener("mw-auth-ready", main, { once: true });
