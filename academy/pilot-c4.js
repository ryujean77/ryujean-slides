import "./auth.js";

const auth = window.mwAuth;
const status = document.querySelector("#c4-checkout-status");
const login = document.querySelector("#c4-login");
const checkout = document.querySelector("#c4-checkout");
const start = document.querySelector("#c4-start");
const returning = new URLSearchParams(location.search).has("paid");

function showActive() {
  status.textContent = "수강권이 열렸습니다.";
  checkout.hidden = true;
  start.hidden = false;
}

async function initialize() {
  const user = await auth?.ready;
  if (!user?.emailVerified) {
    status.textContent = "이메일 인증을 마친 마이웨이 계정으로 로그인해 주세요.";
    if (returning) login.href = "login.html?next=pilot-c4.html%3Fpaid%3D1";
    return;
  }
  login.hidden = true;
  document.querySelector("#c4-member").hidden = false;
  document.querySelector("#c4-member-id").textContent = user.uid;
  if (returning) status.textContent = "그로블 결제를 확인하는 중입니다.";
  for (let attempt = 0; attempt < (returning ? 12 : 1); attempt += 1) {
    const response = await auth.api("/c4-checkout");
    if (!response.ok) throw new Error("checkout status");
    if ((await response.json()).active) return showActive();
    if (returning && attempt < 11) await new Promise((resolve) => setTimeout(resolve, 2500));
  }
  if (returning) {
    status.textContent = "아직 결제 확인이 끝나지 않았습니다. 결제하셨다면 다시 결제하지 말고 잠시 뒤 이 페이지를 새로고침해 주세요.";
    return;
  }
  status.textContent = "결제창에 표시되는 회원 번호 입력란에 아래 번호를 넣어 주세요.";
  checkout.hidden = false;
}

checkout.addEventListener("click", async () => {
  checkout.disabled = true;
  try {
    const response = await auth.api("/c4-checkout", { method: "POST" });
    if (!response.ok) throw new Error("checkout");
    const { active, url } = await response.json();
    if (active) return showActive();
    if (!/^https:\/\/www\.groble\.im\/payment\/pxg539\?ref=[a-f0-9-]{36}$/.test(url)) throw new Error("checkout URL");
    location.assign(url);
  } catch {
    status.textContent = "결제창을 열지 못했습니다. 잠시 뒤 다시 시도해 주세요.";
    checkout.disabled = false;
  }
});

initialize().catch(() => {
  status.textContent = "수강권 상태를 확인하지 못했습니다. 잠시 뒤 이 페이지를 새로고침해 주세요.";
});
