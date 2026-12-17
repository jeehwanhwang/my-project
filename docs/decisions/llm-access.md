# 언어 모델 호출 방식

## Decisions

- 언어 모델 호출은 Vercel AI SDK(`ai` 패키지)로 합니다. 제공사 SDK(`openai`, `@anthropic-ai/sdk` 등)나 직접 `fetch`로 호출하지 않습니다.
- 모델 접근은 Vercel AI Gateway를 거칩니다. 키는 `AI_GATEWAY_API_KEY` 하나이고, 모델은 `provider/model` 형식 문자열로 고릅니다.
- 모델 ID는 기억으로 쓰지 않고, 구현할 때 AI Gateway의 모델 목록에서 확인합니다.

## Boundaries

- 특정 모델이나 제공사를 정하는 결정이 아닙니다. 모델은 기능마다 고르고, Gateway 안에서 바꿉니다.
- 사용법은 이 문서가 아니라 `ai-sdk` 스킬과 `AGENTS.md`의 `ai-sdk-agent-rules` 블록을 따릅니다.

## Why

제공사 키를 직접 쓰면 모델을 바꿀 때마다 계정, 키, 호출 코드가 함께 바뀝니다. AI Gateway를 쓰면 키 하나로 여러 제공사의 모델을 부를 수 있고, 모델 교체가 문자열 하나로 끝납니다. AI SDK의 공식 스킬도 Gateway를 기본 경로로 권합니다.

## Reconsider when

- Gateway가 필요한 모델을 제공하지 않거나, Gateway를 거치는 비용과 지연이 제공사 직접 호출보다 눈에 띄게 불리해질 때
- Vercel 계정을 쓸 수 없는 배포 환경으로 옮길 때

## Still-rejected alternatives

- 제공사 키로 직접 호출 — 제공사마다 계정과 키를 따로 관리해야 하고, 모델을 바꾸면 호출 코드도 바뀝니다. 특정 제공사 전용 기능이 꼭 필요해지면 다시 봅니다.
