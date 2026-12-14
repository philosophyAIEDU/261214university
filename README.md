# 필로소피 입시 & 영어 세특 AI 상담소

입시 용어를 모르는 학부모와 학생에게 학년·성적·진로에 맞춘 대입 길잡이를 쉬운 말로 안내하고, 영어 교과와 연계한 탐구 활동을 설계해 주는 AI 상담 사이트입니다. 마지막에는 1:1 클리닉 상담으로 자연스럽게 연결합니다.

## 폴더 구성

| 경로 | 내용 |
|---|---|
| `prompt/system-prompt.md` | 상담 AI의 마스터 프롬프트. Claude Projects나 GPTs에 그대로 붙여 넣어도 됩니다. 사이트도 이 파일을 씁니다. |
| `examples/sample-consultation.md` | "고1, 내신 3등급, 컴퓨터공학과" 예시 상담 답변 (품질 비교 기준) |
| `public/` | 상담 화면 (HTML/CSS/JS) |
| `netlify/functions/chat.mjs` | Claude API를 호출하는 서버 함수. API 키는 브라우저에 노출되지 않습니다. |
| `scripts/` | 프롬프트 변환 스크립트, 로컬 테스트 서버 |

## 프롬프트만 쓰는 경우 (Claude Projects / GPTs)

1. `prompt/system-prompt.md` 내용을 프로젝트 지침(Instructions)에 붙여 넣습니다.
2. 맨 아래 4단계의 `{{CONSULT_CTA}}`를 상담 신청 링크나 연락 방법 문구로 바꿉니다.
3. 교육부 [학교생활기록부 기재요령]과 대학 학종 안내 자료 PDF를 지식 파일로 함께 올리면 답변이 더 정확해집니다.

## 사이트로 배포하는 경우 (Netlify)

1. 이 저장소를 Netlify에 연결합니다 (Add new site → Import from Git). 빌드 설정은 `netlify.toml`에 들어 있습니다.
2. Site configuration → Environment variables에 다음 값을 넣습니다.
   - `ANTHROPIC_API_KEY`: Claude Console에서 발급한 API 키
   - `CONSULT_CTA`: 4단계 끝에 붙을 안내 문구. 예: `[1:1 상담 신청하기](https://pf.kakao.com/...)`
3. 배포하면 `https://<사이트이름>.netlify.app`에서 바로 상담이 열립니다.

### 로컬에서 미리 보기

```bash
npm install
```

```bash
ANTHROPIC_API_KEY=sk-ant-... npm run dev
```

브라우저에서 http://localhost:8888 을 엽니다.

## 운영 메모

- **모델:** Claude Opus 5.5 (`claude-opus-5-5`), effort `medium`. 드물게 안전 분류기가 답변을 거절하면 서버 측 fallback이 다른 모델로 이어서 답합니다.
- **비용 보호:** 대화당 최대 40개 메시지, 메시지당 4,000자로 제한합니다. Netlify에는 기본 요청 제한이 없으므로, 공개 후 사용량이 많아지면 Claude Console에서 월 사용 한도(spend limit)를 꼭 설정하세요.
- **개인정보:** 대화는 사용자의 브라우저 탭(sessionStorage)에만 남고 서버에 저장하지 않습니다. 화면에 개인정보 입력 자제 안내가 있습니다.
- **제도 정보 갱신:** 프롬프트의 "기준 시점과 제도 지식" 표는 2026년 12월 기준입니다. 매년 3월(새 학년)과 대입 시행계획 발표 때 학년 표를 한 칸씩 갱신하세요.
