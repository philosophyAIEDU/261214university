// 상담 화면: 대화 기록을 브라우저 탭에만 보관하고, 매 질문마다 전체 대화를 /api/chat 으로 보냅니다.
const log = document.getElementById("log");
const form = document.getElementById("form");
const input = document.getElementById("input");
const send = document.getElementById("send");
const STORE = "philosophy-counsel-history";

let history = JSON.parse(sessionStorage.getItem(STORE) || "[]");

const render = (md) => DOMPurify.sanitize(marked.parse(md, { breaks: true }));

function addBubble(role, content) {
  const el = document.createElement("article");
  el.className = `msg ${role === "user" ? "user" : "bot"}`;
  if (role === "user") el.textContent = content;
  else el.innerHTML = render(content);
  log.appendChild(el);
  return el;
}

function scrollDown() {
  window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
}

function save() {
  sessionStorage.setItem(STORE, JSON.stringify(history));
}

async function ask(question) {
  question = question.trim();
  if (!question || send.disabled) return;
  send.disabled = true;
  input.value = "";
  autosize();

  history.push({ role: "user", content: question });
  addBubble("user", question);
  const bubble = addBubble("assistant", "");
  bubble.classList.add("typing");
  scrollDown();

  let answer = "";
  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ messages: history }),
    });
    if (!res.ok || !res.body) throw new Error((await res.text()) || "응답을 받지 못했습니다.");
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      answer += decoder.decode(value, { stream: true });
      bubble.innerHTML = render(answer);
    }
    answer = answer.trim();
    if (!answer) throw new Error("빈 응답을 받았습니다. 다시 시도해 주세요.");
    history.push({ role: "assistant", content: answer });
  } catch (err) {
    history.pop(); // 실패한 질문은 기록에서 빼서 다시 보낼 수 있게 합니다
    bubble.innerHTML = render(`⚠️ ${err.message}`);
    input.value = question;
    autosize();
  } finally {
    bubble.classList.remove("typing");
    save();
    send.disabled = false;
    input.focus();
  }
}

function autosize() {
  input.style.height = "auto";
  input.style.height = `${Math.min(input.scrollHeight, 160)}px`;
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  ask(input.value);
});
input.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    ask(input.value);
  }
});
input.addEventListener("input", autosize);
document.getElementById("chips").addEventListener("click", (e) => {
  if (e.target.tagName === "BUTTON") ask(e.target.textContent);
});
document.getElementById("reset").addEventListener("click", () => {
  if (history.length && !confirm("지금까지의 상담 내용을 지우고 새로 시작할까요?")) return;
  history = [];
  save();
  log.querySelectorAll(".msg:not(.intro)").forEach((el) => el.remove());
  input.focus();
});

// 새로고침해도 같은 탭에서는 대화가 이어집니다
for (const m of history) addBubble(m.role, m.content);
