import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";

import { CRISIS_GUIDANCE } from "@/lib/tarot/crisis";

const requestReading = vi.fn();
// 네트워크 예외는 vi.fn의 결과 추적과 얽혀 테스트가 실패하므로, 이 한 경우만 일반 함수로 대신한다.
let throwNext = false;
vi.mock("@/app/actions", () => ({
  requestReading: (...a: unknown[]) => {
    if (throwNext) return Promise.reject(new Error("network"));
    return requestReading(...a);
  },
}));

import { TarotApp } from "./tarot-app";

const reading = { past: "과거 풀이", present: "현재 풀이", future: "미래 풀이", closing: "푹 주무세요" };

beforeEach(() => {
  requestReading.mockReset();
  throwNext = false;
});

async function submit(user: ReturnType<typeof userEvent.setup>, text = "내일 발표가 걱정돼요") {
  await user.type(screen.getByLabelText("지금 고민이나 기분"), text);
  await user.click(screen.getByRole("button", { name: "카드 3장 뽑기" }));
}

test("앱 제목은 자기 전 3분 타로이다", () => {
  render(<TarotApp initialLimited={false} />);
  expect(screen.getByRole("heading", { level: 1, name: "자기 전 3분 타로" })).toBeInTheDocument();
});

test("빈 입력이면 뽑기 버튼이 비활성이다 (인수 조건 3)", async () => {
  const user = userEvent.setup();
  render(<TarotApp initialLimited={false} />);
  const button = screen.getByRole("button", { name: "카드 3장 뽑기" });
  expect(button).toBeDisabled();
  await user.type(screen.getByLabelText("지금 고민이나 기분"), "   ");
  expect(button).toBeDisabled();
  expect(requestReading).not.toHaveBeenCalled();
});

test("뽑으면 고민, 카드 3장, 해석, 다시 하기 순서로 보이고 다시 하기는 결과를 지운다 (1, 7)", async () => {
  requestReading.mockResolvedValue({ status: "reading", reading });
  const user = userEvent.setup();
  render(<TarotApp initialLimited={false} />);
  await submit(user);

  expect(await screen.findByTestId("reading")).toHaveTextContent("과거 풀이");
  expect(screen.getByTestId("worry-quote")).toHaveTextContent("내일 발표가 걱정돼요");
  const slots = screen.getAllByTestId("tarot-slot");
  expect(slots).toHaveLength(3);
  ["과거", "현재", "미래"].forEach((name, i) => expect(slots[i]).toHaveTextContent(name));
  slots.forEach((s) => expect(s.querySelector("img")).toBeTruthy());
  const { cardIds } = requestReading.mock.calls[0][0];
  expect(new Set(cardIds).size).toBe(3);

  await user.click(screen.getByRole("button", { name: "새 고민으로 다시 하기" }));
  expect(screen.queryByTestId("reading")).toBeNull();
  expect(screen.getByLabelText("지금 고민이나 기분")).toHaveValue("");
});

test("위기 입력이면 카드와 해석 없이 고정 안내와 109만 보인다 (4)", async () => {
  requestReading.mockResolvedValue({ status: "crisis" });
  const user = userEvent.setup();
  render(<TarotApp initialLimited={false} />);
  await submit(user, "사라지고 싶어요");

  const box = await screen.findByTestId("crisis-guidance");
  expect(box).toHaveTextContent(CRISIS_GUIDANCE.body);
  // 제목은 위기 안내 화면에서도 같다.
  expect(screen.getByRole("heading", { level: 1, name: "자기 전 3분 타로" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /109/ })).toHaveAttribute("href", "tel:109");
  expect(screen.queryByTestId("tarot-slot")).toBeNull();
  expect(screen.queryByTestId("reading")).toBeNull();
  expect(screen.queryByTestId("worry-quote")).toBeNull();
  await user.click(screen.getByRole("button", { name: "처음으로" }));
  expect(screen.getByLabelText("지금 고민이나 기분")).toHaveValue("");
});

test("한도 상태면 가벼운 안내를 보이고 뽑을 수 없다 (5)", () => {
  render(<TarotApp initialLimited />);
  expect(screen.getByTestId("limit-notice")).toHaveTextContent("오늘의 카드는 여기까지예요");
  expect(screen.getByLabelText("지금 고민이나 기분")).toBeDisabled();
  expect(screen.getByRole("button", { name: "카드 3장 뽑기" })).toBeDisabled();
});

test("서버가 한도를 알려 오면 한도 안내로 바뀐다 (5)", async () => {
  requestReading.mockResolvedValue({ status: "limited" });
  const user = userEvent.setup();
  render(<TarotApp initialLimited={false} />);
  await submit(user);
  expect(await screen.findByTestId("limit-notice")).toBeInTheDocument();
  expect(screen.queryByTestId("tarot-slot")).toBeNull();
});

test("실패하면 오류 안내가 보이고, 다시 시도하면 같은 카드 3장으로 요청한다 (6)", async () => {
  requestReading.mockResolvedValueOnce({ status: "error" }).mockResolvedValueOnce({ status: "reading", reading });
  const user = userEvent.setup();
  render(<TarotApp initialLimited={false} />);
  await submit(user);

  const notice = await screen.findByTestId("failure-notice");
  expect(notice).toHaveTextContent("오늘 횟수에 들어가지 않아요");
  await user.click(screen.getByRole("button", { name: "다시 시도" }));
  await waitFor(() => expect(screen.getByTestId("reading")).toBeInTheDocument());

  expect(requestReading).toHaveBeenCalledTimes(2);
  expect(requestReading.mock.calls[1][0]).toEqual(requestReading.mock.calls[0][0]);
});

test("호출이 예외로 끝나도 오류 안내로 넘어가고 처음으로 돌아갈 수 있다 (6)", async () => {
  throwNext = true;
  const user = userEvent.setup();
  render(<TarotApp initialLimited={false} />);
  await submit(user);
  await screen.findByTestId("failure-notice");
  await user.click(screen.getByRole("button", { name: "처음으로" }));
  expect(screen.getByRole("button", { name: "카드 3장 뽑기" })).toBeDisabled();
});

test("해석을 기다리는 동안 기다림 표시가 보이고 카드가 뒷면에서 한 장씩 앞면으로 뒤집힌다", async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  try {
    let resolve!: (v: unknown) => void;
    requestReading.mockReturnValue(new Promise((r) => (resolve = r)));
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<TarotApp initialLimited={false} />);
    await submit(user);

    expect(screen.getByRole("status")).toHaveTextContent("카드를 섞고 있어요");
    const flipped = () => screen.getAllByTestId("tarot-card").map((c) => c.getAttribute("data-flipped"));
    expect(flipped()).toEqual(["false", "false", "false"]);
    await act(() => vi.advanceTimersByTimeAsync(950));
    expect(flipped()).toEqual(["true", "false", "false"]);
    await act(() => vi.advanceTimersByTimeAsync(700));
    expect(flipped()).toEqual(["true", "true", "true"]);
    expect(screen.queryByTestId("reading")).toBeNull();

    resolve({ status: "reading", reading });
    expect(await screen.findByTestId("reading")).toBeInTheDocument();
    expect(screen.queryByRole("status")).toBeNull();
  } finally {
    vi.useRealTimers();
  }
});
