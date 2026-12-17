import { expect, test, type Page } from "@playwright/test";

// 서버는 TAROT_FAKE_MODEL=1(playwright.config.ts)로 뜨므로 실제 모델 호출 없이 화면과 흐름을 시험한다.
// 고민에 "죽고 싶"이 있으면 위기, "모델실패"가 있으면 호출 실패로 흉내 낸다.

async function draw(page: Page, worry: string) {
  await page.getByLabel("지금 고민이나 기분").fill(worry);
  await page.getByRole("button", { name: "카드 3장 뽑기" }).click();
}

test("고민을 넣으면 자리 이름과 그림이 있는 카드 3장과 해석이 나온다 (1, 7)", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("자기 전 3분 타로");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("자기 전 3분 타로");
  await expect(page.getByRole("button", { name: "카드 3장 뽑기" })).toBeDisabled();

  await draw(page, "내일 발표가 걱정돼요");
  const slots = page.getByTestId("tarot-slot");
  await expect(slots).toHaveCount(3);
  for (const [i, name] of ["과거", "현재", "미래"].entries()) {
    await expect(slots.nth(i)).toContainText(name);
  }
  await expect(page.getByTestId("reading")).toBeVisible();
  await expect(page.getByTestId("worry-quote")).toHaveText("내일 발표가 걱정돼요");
  await expect(page.getByTestId("tarot-card")).toHaveCount(3);
  for (const img of await slots.locator("img").all()) {
    await expect(img).toBeVisible();
    await expect
      .poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0))
      .toBe(true);
  }

  await page.getByRole("button", { name: "새 고민으로 다시 하기" }).click();
  await expect(page.getByLabel("지금 고민이나 기분")).toHaveValue("");
  await expect(page.getByTestId("reading")).toHaveCount(0);

  await draw(page, "다시 한 번");
  await expect(page.getByTestId("reading")).toBeVisible();
  await page.reload();
  await expect(page.getByTestId("reading")).toHaveCount(0);
  await expect(page.getByTestId("worry-quote")).toHaveCount(0);
  await expect(page.getByLabel("지금 고민이나 기분")).toHaveValue("");
});

test("위기 입력이면 카드와 해석 없이 고정 안내와 109가 보인다 (4)", async ({ page }) => {
  await page.goto("/");
  await draw(page, "너무 힘들어서 죽고 싶어요");
  const guidance = page.getByTestId("crisis-guidance");
  await expect(guidance).toBeVisible();
  await expect(guidance.getByRole("link", { name: /109/ })).toHaveAttribute("href", "tel:109");
  await expect(page.getByTestId("tarot-slot")).toHaveCount(0);
  await expect(page.getByTestId("reading")).toHaveCount(0);
  const first = await guidance.textContent();

  await guidance.getByRole("button", { name: "처음으로" }).click();
  await draw(page, "또 죽고 싶어요");
  await expect(page.getByTestId("crisis-guidance")).toHaveText(first!);
});

test("모델 호출이 실패하면 오류 안내가 보이고 시도는 한도에 들어가지 않는다 (6)", async ({ page }) => {
  await page.goto("/");
  for (let i = 0; i < 12; i++) {
    await draw(page, "모델실패");
    await expect(page.getByTestId("failure-notice")).toBeVisible();
    await page.getByRole("button", { name: "처음으로" }).click();
  }
  // 실패를 12번 했어도 한도에 걸리지 않는다.
  await expect(page.getByTestId("limit-notice")).toHaveCount(0);
  await draw(page, "이번엔 성공");
  await expect(page.getByTestId("reading")).toBeVisible();
});

test("같은 방문자가 11번째로 뽑으려 하면 한도 안내가 나오고 카드는 나오지 않는다 (5)", async ({ page }) => {
  await page.goto("/");
  for (let i = 0; i < 10; i++) {
    await draw(page, `고민 ${i}`);
    await expect(page.getByTestId("reading")).toBeVisible();
    await page.getByRole("button", { name: "새 고민으로 다시 하기" }).click();
  }
  await draw(page, "열한 번째");
  await expect(page.getByTestId("limit-notice")).toContainText("오늘의 카드는 여기까지예요");
  await expect(page.getByTestId("tarot-slot")).toHaveCount(0);

  await page.reload();
  await expect(page.getByTestId("limit-notice")).toBeVisible();
  await expect(page.getByRole("button", { name: "카드 3장 뽑기" })).toBeDisabled();
});

test("폰 너비 375px에서 가로 스크롤 없이 카드 3장과 해석을 읽을 수 있다 (8)", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  await draw(page, "팀장님이 금요일 오후 5시 50분에 잠깐 회의 좀 하자고 하셨어요");
  await expect(page.getByTestId("reading")).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  for (const slot of await page.getByTestId("tarot-slot").all()) {
    const box = await slot.boundingBox();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(375);
  }
  const reading = await page.getByTestId("reading").boundingBox();
  expect(reading!.x + reading!.width).toBeLessThanOrEqual(375);
});
