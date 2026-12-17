export const DAILY_LIMIT = 10;
export const USAGE_COOKIE = "tarot_usage";

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

/** 하루의 경계는 한국 시간 자정이다. */
export function dayKey(now: Date): string {
  return new Date(now.getTime() + KST_OFFSET_MS).toISOString().slice(0, 10);
}

export function secondsUntilNextDay(now: Date): number {
  const msIntoDay = (now.getTime() + KST_OFFSET_MS) % (24 * 60 * 60 * 1000);
  return Math.max(1, Math.ceil((24 * 60 * 60 * 1000 - msIntoDay) / 1000));
}

/** 쿠키 값은 "YYYY-MM-DD:횟수"이다. 날짜가 오늘이 아니거나 모양이 어긋나면 0회로 본다. */
export function usedToday(cookieValue: string | undefined, now: Date): number {
  const match = cookieValue?.match(/^(\d{4}-\d{2}-\d{2}):(\d{1,4})$/);
  if (!match || match[1] !== dayKey(now)) return 0;
  return Number(match[2]);
}

export function isLimited(cookieValue: string | undefined, now: Date): boolean {
  return usedToday(cookieValue, now) >= DAILY_LIMIT;
}

export function nextUsageCookie(cookieValue: string | undefined, now: Date): string {
  return `${dayKey(now)}:${usedToday(cookieValue, now) + 1}`;
}
