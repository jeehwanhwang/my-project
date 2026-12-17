import type { LanguageModel } from "ai";

/** AI Gateway의 `provider/model` 문자열. 구현할 때 모델 목록에서 확인한 ID다. 무료 등급에서 쓸 수 있고 한국어 문체가 가장 자연스러웠던 모델이며, 품질은 eval로 확인한다. */
export const MODEL_ID = "openai/gpt-5.4-nano";

export async function getModel(): Promise<LanguageModel> {
  if (process.env.TAROT_FAKE_MODEL === "1" && process.env.NODE_ENV !== "production") {
    const { createFakeModel } = await import("./fake-model");
    return createFakeModel();
  }
  return MODEL_ID;
}
