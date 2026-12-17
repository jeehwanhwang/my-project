import { cookies } from "next/headers";

import { isLimited, nextUsageCookie, secondsUntilNextDay, USAGE_COOKIE } from "./limit";

export async function isVisitorLimited(now = new Date()): Promise<boolean> {
  const store = await cookies();
  return isLimited(store.get(USAGE_COOKIE)?.value, now);
}

export async function recordDraw(now = new Date()): Promise<void> {
  const store = await cookies();
  store.set(USAGE_COOKIE, nextUsageCookie(store.get(USAGE_COOKIE)?.value, now), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: secondsUntilNextDay(now),
    path: "/",
  });
}
