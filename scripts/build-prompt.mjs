// prompt/system-prompt.md 를 서버 함수가 번들할 수 있는 JS 모듈로 변환합니다.
// 프롬프트를 고칠 때는 prompt/system-prompt.md 만 수정하세요.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const src = new URL("../prompt/system-prompt.md", import.meta.url);
const outDir = new URL("../netlify/functions/_generated/", import.meta.url);
const prompt = readFileSync(src, "utf8");

mkdirSync(outDir, { recursive: true });
writeFileSync(
  new URL("system-prompt.mjs", outDir),
  `// 자동 생성 파일: 직접 수정하지 마세요 (npm run build)\nexport const SYSTEM_PROMPT = ${JSON.stringify(prompt)};\n`,
);
console.log(`system prompt built (${prompt.length} chars)`);
