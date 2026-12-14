// 상담 챗봇 API: POST /api/chat
// 요청 본문: { messages: [{ role: "user" | "assistant", content: string }, ...] }
// 응답: 답변 텍스트를 조각 단위로 흘려보내는(streaming) text/plain
import Anthropic from "@anthropic-ai/sdk";
import { SYSTEM_PROMPT } from "./_generated/system-prompt.mjs";

const MODEL = "claude-opus-5-5";
const MAX_TURNS = 40; // 한 대화에서 받는 최대 메시지 수 (비용 보호)
const MAX_CHARS = 4000; // 메시지 하나의 최대 글자 수

const client = new Anthropic(); // ANTHROPIC_API_KEY 환경변수를 읽습니다

function buildSystemPrompt() {
  const cta = process.env.CONSULT_CTA?.trim() || "";
  return SYSTEM_PROMPT.replace("{{CONSULT_CTA}}", cta);
}

function validate(body) {
  const messages = body?.messages;
  if (!Array.isArray(messages) || messages.length === 0) return "메시지가 비어 있습니다.";
  if (messages.length > MAX_TURNS) return "대화가 너무 길어졌습니다. 새 상담을 시작해 주세요.";
  for (const [i, m] of messages.entries()) {
    const expected = i % 2 === 0 ? "user" : "assistant";
    if (m?.role !== expected || typeof m.content !== "string" || !m.content.trim()) {
      return "대화 형식이 올바르지 않습니다.";
    }
    if (m.content.length > MAX_CHARS) return `한 번에 ${MAX_CHARS}자까지 입력할 수 있습니다.`;
  }
  if (messages.at(-1).role !== "user") return "마지막 메시지는 질문이어야 합니다.";
  return null;
}

const text = (body, status) =>
  new Response(body, { status, headers: { "content-type": "text/plain; charset=utf-8" } });

export default async (req) => {
  if (req.method !== "POST") return text("POST만 지원합니다.", 405);
  if (!process.env.ANTHROPIC_API_KEY) {
    return text("서버에 ANTHROPIC_API_KEY가 설정되지 않았습니다. 관리자에게 문의해 주세요.", 500);
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return text("요청 형식이 올바르지 않습니다.", 400);
  }
  const error = validate(body);
  if (error) return text(error, 400);

  const stream = client.beta.messages.stream({
    model: MODEL,
    max_tokens: 16000,
    output_config: { effort: "medium" },
    // 안전 분류기가 드물게 답변을 거절하면 서버가 다른 모델로 이어서 답하게 합니다.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: [{ type: "text", text: buildSystemPrompt(), cache_control: { type: "ephemeral" } }],
    messages: body.messages.map(({ role, content }) => ({ role, content })),
  });

  const encoder = new TextEncoder();
  const readable = new ReadableStream({
    async start(controller) {
      try {
        for await (const event of stream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            controller.enqueue(encoder.encode(event.delta.text));
          }
        }
        const final = await stream.finalMessage();
        if (final.stop_reason === "refusal") {
          controller.enqueue(
            encoder.encode("\n\n죄송합니다. 이 질문에는 답변을 드리기 어렵습니다. 입시나 학습과 관련해 다른 질문을 해 주세요."),
          );
        } else if (final.stop_reason === "max_tokens") {
          controller.enqueue(encoder.encode("\n\n(답변이 길어 여기서 끊겼습니다. \"이어서 설명해 주세요\"라고 입력해 주세요.)"));
        }
      } catch (err) {
        console.error("Claude API error:", err?.status, err?.message);
        const msg =
          err instanceof Anthropic.RateLimitError
            ? "지금 상담 요청이 많습니다. 잠시 후 다시 시도해 주세요."
            : "일시적인 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.";
        controller.enqueue(encoder.encode(`\n\n${msg}`));
      } finally {
        controller.close();
      }
    },
    cancel() {
      stream.abort();
    },
  });

  return new Response(readable, {
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
  });
};
