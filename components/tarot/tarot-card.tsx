import Image from "next/image";

import { cardImagePath, type Card } from "@/lib/tarot/deck";
import { cn } from "@/lib/utils";

/** 뒷면으로 나타났다가 flipped가 되면 앞면으로 뒤집히는 카드 한 장. 자리 이름이 위에 붙는다. */
export function TarotCard({
  slot,
  card,
  flipped,
  shuffling,
}: {
  slot: string;
  card: Card;
  flipped: boolean;
  shuffling: boolean;
}) {
  return (
    <li className="flex min-w-0 flex-col items-center gap-1.5" data-testid="tarot-slot">
      <span className="text-xs font-medium tracking-wide text-muted-foreground">{slot}</span>
      <div className="aspect-[7/12] w-full [perspective:800px]">
        <div
          data-testid="tarot-card"
          data-flipped={flipped}
          className={cn(
            "relative h-full w-full transition-transform duration-500 [transform-style:preserve-3d] motion-reduce:transition-none",
            flipped && "[transform:rotateY(180deg)]",
            shuffling && !flipped && "motion-safe:animate-pulse",
          )}
        >
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-lg border border-primary bg-primary [backface-visibility:hidden] bg-[radial-gradient(circle_at_50%_50%,color-mix(in_oklch,var(--primary-foreground)_35%,transparent)_0_14%,transparent_15%),repeating-linear-gradient(45deg,color-mix(in_oklch,var(--primary)_88%,black)_0_8px,var(--primary)_8px_16px)]"
          />
          <div className="absolute inset-0 flex flex-col gap-1 overflow-hidden rounded-lg border bg-card p-1.5 [backface-visibility:hidden] [transform:rotateY(180deg)]">
            <div className="relative min-h-0 flex-1">
              <Image
                src={cardImagePath(card)}
                alt={`${card.numeral}. ${card.name} 카드 그림`}
                fill
                sizes="(max-width: 560px) 30vw, 170px"
                className="rounded-sm object-cover"
              />
            </div>
            <span className="grid min-h-[2.6em] place-items-center text-center text-[0.8125rem] leading-snug font-semibold">
              {card.numeral}. {card.name}
            </span>
          </div>
        </div>
      </div>
    </li>
  );
}
