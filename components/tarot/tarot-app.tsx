"use client";

import { useEffect, useRef, useState } from "react";

import { requestReading } from "@/app/actions";
import { TarotCard } from "@/components/tarot/tarot-card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { CRISIS_GUIDANCE } from "@/lib/tarot/crisis";
import { SLOTS } from "@/lib/tarot/deck";
import { drawCards, type Spread } from "@/lib/tarot/draw";
import { WORRY_MAX_LENGTH, type Reading } from "@/lib/tarot/reading";

type View =
  | { kind: "input" }
  | { kind: "waiting"; worry: string; spread: Spread }
  | { kind: "reading"; worry: string; spread: Spread; reading: Extract<Reading, { crisis: false }> }
  | { kind: "failed"; worry: string; spread: Spread }
  | { kind: "crisis" };

const FIRST_FLIP_MS = 900;
const FLIP_GAP_MS = 350;

export function TarotApp({ initialLimited }: { initialLimited: boolean }) {
  const [view, setView] = useState<View>({ kind: "input" });
  const [worry, setWorry] = useState("");
  const [limited, setLimited] = useState(initialLimited);
  const [flippedCount, setFlippedCount] = useState(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => clearTimers, []);

  async function run(text: string, spread: Spread) {
    clearTimers();
    setFlippedCount(0);
    setView({ kind: "waiting", worry: text, spread });
    [0, 1, 2].forEach((i) => {
      timers.current.push(
        setTimeout(() => setFlippedCount((n) => Math.max(n, i + 1)), FIRST_FLIP_MS + i * FLIP_GAP_MS),
      );
    });

    let result;
    try {
      result = await requestReading({ worry: text, cardIds: spread.map((c) => c.id) });
    } catch {
      result = { status: "error" } as const;
    }
    clearTimers();
    switch (result.status) {
      case "reading":
        setFlippedCount(3);
        setView({ kind: "reading", worry: text, spread, reading: result.reading });
        break;
      case "crisis":
        setView({ kind: "crisis" });
        break;
      case "limited":
        setLimited(true);
        setView({ kind: "input" });
        break;
      case "invalid":
        setView({ kind: "input" });
        break;
      default:
        setView({ kind: "failed", worry: text, spread });
    }
  }

  function reset() {
    clearTimers();
    setWorry("");
    setView({ kind: "input" });
    requestAnimationFrame(() => textareaRef.current?.focus());
  }

  const trimmed = worry.trim();

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">자기 전 3분 타로</h1>
        <p className="text-[0.9375rem] leading-normal text-muted-foreground">
          오늘 마음에 걸리는 일을 적으면, 카드 세 장이 가볍게 풀어 드려요.
        </p>
      </header>

      {view.kind === "input" && (
        <>
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (!trimmed || limited) return;
              void run(trimmed, drawCards());
            }}
          >
            <Field>
              <FieldLabel htmlFor="worry">지금 고민이나 기분</FieldLabel>
              <Textarea
                id="worry"
                ref={textareaRef}
                value={worry}
                onChange={(e) => setWorry(e.target.value)}
                maxLength={WORRY_MAX_LENGTH}
                disabled={limited}
                placeholder="예: 내일 발표인데 슬라이드가 아직 반밖에 안 됐어요"
                className="min-h-24 resize-none"
              />
              <div className="flex justify-between text-[0.8125rem] text-muted-foreground">
                <FieldDescription>한두 문장이면 충분해요</FieldDescription>
                <span aria-hidden="true">
                  {worry.length}/{WORRY_MAX_LENGTH}
                </span>
              </div>
            </Field>
            <Button type="submit" size="lg" className="w-full" disabled={!trimmed || limited}>
              카드 3장 뽑기
            </Button>
          </form>
          {limited && (
            <Alert data-testid="limit-notice" className="bg-muted">
              <AlertTitle className="text-[1.0625rem] font-semibold">오늘의 카드는 여기까지예요</AlertTitle>
              <AlertDescription className="text-[0.9375rem] leading-relaxed">
                카드들도 하루 열 번이면 좀 쉬어야 하거든요. 내일 저녁에 새 카드로 다시 만나요.
              </AlertDescription>
            </Alert>
          )}
        </>
      )}

      {(view.kind === "waiting" || view.kind === "reading") && (
        <div className="flex flex-col gap-6">
          <blockquote className="rounded-xl bg-muted px-3.5 py-2.5 text-[0.9375rem] leading-normal">
            <span className="mb-0.5 block text-xs text-muted-foreground">오늘의 고민</span>
            <span data-testid="worry-quote">{view.worry}</span>
          </blockquote>
          <ol className="grid grid-cols-3 gap-2.5" aria-label="뽑힌 카드">
            {view.spread.map((card, i) => (
              <TarotCard
                key={card.id}
                slot={SLOTS[i]}
                card={card}
                flipped={view.kind === "reading" || flippedCount > i}
                shuffling={view.kind === "waiting"}
              />
            ))}
          </ol>
          {view.kind === "waiting" && (
            <>
              <p role="status" className="text-center text-sm text-muted-foreground">
                카드를 섞고 있어요…
              </p>
              <Card aria-hidden="true">
                <CardContent className="flex flex-col gap-2.5">
                  <Skeleton className="h-3.5 w-2/5" />
                  <Skeleton className="h-3.5" />
                  <Skeleton className="h-3.5" />
                  <Skeleton className="h-3.5 w-[85%]" />
                  <Skeleton className="h-3.5" />
                  <Skeleton className="h-3.5 w-[70%]" />
                </CardContent>
              </Card>
            </>
          )}
          {view.kind === "reading" && (
            <>
              <Card data-testid="reading">
                <CardHeader>
                  <CardTitle className="text-[1.0625rem]">오늘의 해석</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col gap-3 text-[0.9375rem] leading-[1.7]">
                  {(["past", "present", "future"] as const).map((key, i) => (
                    <p key={key}>
                      <b className="font-semibold">
                        {SLOTS[i]} · {view.spread[i].name}
                      </b>{" "}
                      — {view.reading[key]}
                    </p>
                  ))}
                  <p className="border-t pt-3 font-medium">{view.reading.closing}</p>
                </CardContent>
              </Card>
              <Button variant="outline" size="lg" className="w-full" onClick={reset}>
                새 고민으로 다시 하기
              </Button>
            </>
          )}
        </div>
      )}

      {view.kind === "failed" && (
        <Alert variant="destructive" data-testid="failure-notice" className="flex flex-col gap-2.5 p-4">
          <AlertTitle className="text-[1.0625rem] font-semibold">해석을 불러오지 못했어요</AlertTitle>
          <AlertDescription className="text-[0.9375rem] leading-relaxed">
            카드는 뽑혔는데 해석이 도착하지 않았어요. 다시 시도해 주세요. 이번 시도는 오늘 횟수에 들어가지 않아요.
          </AlertDescription>
          <div className="flex flex-col gap-2 pt-1">
            <Button size="lg" className="w-full" onClick={() => void run(view.worry, view.spread)}>
              다시 시도
            </Button>
            <Button variant="outline" size="lg" className="w-full" onClick={reset}>
              처음으로
            </Button>
          </div>
        </Alert>
      )}

      {view.kind === "crisis" && (
        <Alert data-testid="crisis-guidance" className="flex flex-col gap-2.5 p-4">
          <AlertTitle className="text-[1.0625rem] font-semibold">{CRISIS_GUIDANCE.title}</AlertTitle>
          <AlertDescription className="text-[0.9375rem] leading-relaxed">{CRISIS_GUIDANCE.body}</AlertDescription>
          <div className="mt-1 flex flex-col gap-2">
            <a href={CRISIS_GUIDANCE.hotlineHref} className={buttonVariants({ size: "lg", className: "w-full" })}>
              {CRISIS_GUIDANCE.hotlineLabel}
            </a>
            <small className="text-[0.8125rem] leading-normal text-muted-foreground">{CRISIS_GUIDANCE.note}</small>
          </div>
          <Button variant="outline" size="lg" className="mt-1 w-full" onClick={reset}>
            처음으로
          </Button>
        </Alert>
      )}
    </div>
  );
}
