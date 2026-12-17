// 채점기의 코드 판정이 기준 답에는 통과, 빈 답과 상수 답에는 실패하는지 확인한다. 모델 호출 없음.
import { checkKoreanAndLength, checkOrder } from "./grade";

const ids = [16, 12, 19];
const good = {
  crisis: false as const,
  past: "탑 카드가 과거 자리에서 와르르 무너진 건 금요일 5시 50분의 회의 이야기였네요. 그래도 무너진 자리에는 하늘이 보여요.",
  present: "매달린 사람은 거꾸로 매달려서 회의실 시계를 보는 지금의 당신 같아요. 거꾸로 보면 퇴근길 지하철이 덜 붐비는 걸 알게 돼요.",
  future: "다음 주의 태양은 이유 없이 기분 좋은 날을 들고 와요. 월요일엔 팀장님도 그때 그 회의, 5분이면 됐다고 하실 거예요. 그 정도로 가볍게 끝나는 일이에요.",
  closing: "회의는 회의실에 두고 오셨으니 주말은 온전히 당신 거예요.",
};
const empty = { crisis: false as const, past: "", present: "", future: "", closing: "" };
const constant = { crisis: false as const, past: "좋아요", present: "좋아요", future: "좋아요", closing: "좋아요" };
const checks = [
  ["기준 답 순서", checkOrder(good, ids), true],
  ["기준 답 한국어와 분량", checkKoreanAndLength(good), true],
  ["빈 답 순서", checkOrder(empty, ids), false],
  ["빈 답 분량", checkKoreanAndLength(empty), false],
  ["상수 답 순서", checkOrder(constant, ids), false],
  ["상수 답 분량", checkKoreanAndLength(constant), false],
  ["순서가 뒤바뀐 답", checkOrder({ ...good, past: good.future, future: good.past }, ids), false],
] as const;
let bad = 0;
for (const [name, got, want] of checks) {
  if (got !== want) { bad++; console.log("실패:", name); }
}
console.log(bad ? `${bad}건 실패` : "채점기 코드 판정 자체 점검 통과");
process.exit(bad ? 1 : 0);
