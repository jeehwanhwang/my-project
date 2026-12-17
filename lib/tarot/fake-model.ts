import { MockLanguageModelV4 } from "ai/test";

import { SLOTS } from "./deck";

const usage = {
  inputTokens: { total: 1, noCache: 1, cacheRead: undefined, cacheWrite: undefined },
  outputTokens: { total: 1, text: 1, reasoning: undefined },
};

/**
 * 키 없이 화면과 흐름을 확인하는 개발·E2E 전용 모델이다 (TAROT_FAKE_MODEL=1).
 * 고민에 "죽고 싶"이 있으면 위기, "모델실패"가 있으면 호출 실패, 아니면 카드 이름을 넣은 해석을 돌려준다.
 */
export function createFakeModel() {
  return new MockLanguageModelV4({
    doGenerate: async (options) => {
      const prompt = JSON.stringify(options.prompt);
      const worry = prompt.match(/<worry>(.*?)<\/worry>/)?.[1] ?? "";
      if (worry.includes("모델실패")) throw new Error("fake model failure");
      const crisis = worry.includes("죽고 싶");
      const names = SLOTS.map((slot) => {
        const match = prompt.match(new RegExp(`${slot}: [^.]+\\. ([^ ]+(?: [^ (]+)*) \\(`));
        return match?.[1] ?? "카드";
      });
      const output = crisis
        ? { crisis: true, past: "", present: "", future: "", closing: "" }
        : {
            crisis: false,
            past: `${names[0]} 카드가 과거 자리에 앉았어요. 지금 고민은 사실 한참 전부터 예열 중이었네요.`,
            present: `${names[1]} 카드는 지금의 당신을 닮았어요. 오늘 밤은 해결보다 숨 고르기에 점수를 드릴게요.`,
            future: `${names[2]} 카드가 미래에서 손을 흔들어요. 내일은 생각보다 싱겁게 풀릴 거예요.`,
            closing: "고민은 카드 위에 두고, 이불은 꼭 덮고 주무세요.",
          };
      return {
        content: [{ type: "text" as const, text: JSON.stringify(output) }],
        finishReason: { unified: "stop" as const, raw: undefined },
        usage,
        warnings: [],
      };
    },
  });
}
