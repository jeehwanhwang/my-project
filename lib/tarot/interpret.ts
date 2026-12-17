import type { LanguageModel } from "ai";

import { spreadFromIds } from "./draw";
import { generateReading, WORRY_MAX_LENGTH, type Reading } from "./reading";

export type InterpretResult =
  | { status: "reading"; reading: Extract<Reading, { crisis: false }> }
  | { status: "crisis" }
  | { status: "limited" }
  | { status: "invalid" }
  | { status: "error" };

export type InterpretDeps = {
  model: () => Promise<LanguageModel>;
  isLimited: () => Promise<boolean>;
  recordDraw: () => Promise<void>;
};

/**
 * 한 번의 뽑기를 처리한다. 한도 확인 → 해석·위기 판단(모델 호출 한 번) → 성공한 해석만 횟수에 넣는다.
 * 위기 안내와 호출 실패는 횟수에 넣지 않는다.
 */
export async function interpret(
  input: { worry: unknown; cardIds: unknown },
  deps: InterpretDeps,
): Promise<InterpretResult> {
  const worry = typeof input.worry === "string" ? input.worry.trim() : "";
  const spread = spreadFromIds(input.cardIds);
  if (!worry || worry.length > WORRY_MAX_LENGTH || !spread) return { status: "invalid" };
  if (await deps.isLimited()) return { status: "limited" };

  let reading: Reading;
  try {
    reading = await generateReading({ worry, spread, model: await deps.model() });
  } catch (error) {
    // 화면에는 일반 오류 안내만 보이므로, 원인은 서버 로그에서 볼 수 있게 남긴다.
    console.error("[tarot] 해석 생성 실패:", error instanceof Error ? error.message : error);
    return { status: "error" };
  }
  if (reading.crisis) return { status: "crisis" };
  await deps.recordDraw();
  return { status: "reading", reading };
}
