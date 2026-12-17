import type { LanguageModel } from "ai";

/** AI Gateway의 `provider/model` 문자열. 구현할 때 모델 목록에서 확인한 ID다. */
export const MODEL_ID = "anthropic/claude-sonnet-5.5";

export async function getModel(): Promise<LanguageModel> {
  if (process.env.TAROT_FAKE_MODEL === "1" && process.env.NODE_ENV !== "production") {
    const { createFakeModel } = await import("./fake-model");
    return createFakeModel();
  }
  return MODEL_ID;
}
