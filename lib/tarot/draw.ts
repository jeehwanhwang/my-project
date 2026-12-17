import { DECK, type Card } from "./deck";

export type Spread = [Card, Card, Card];

function secureRandomInt(maxExclusive: number): number {
  // 나머지 편향을 피하려고 2^32를 maxExclusive의 배수로 잘라 쓴다.
  const limit = Math.floor(0x1_0000_0000 / maxExclusive) * maxExclusive;
  const buf = new Uint32Array(1);
  do crypto.getRandomValues(buf);
  while (buf[0] >= limit);
  return buf[0] % maxExclusive;
}

/** 서로 다른 카드 3장을 무작위로 뽑아 과거, 현재, 미래 순서로 돌려준다. 고민은 쓰지 않는다. */
export function drawCards(randomInt: (max: number) => number = secureRandomInt): Spread {
  const pool = [...DECK];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return [pool[0], pool[1], pool[2]];
}

/** 클라이언트가 보낸 카드 번호가 서로 다른 덱 안의 카드 3장일 때만 Spread로 바꾼다. */
export function spreadFromIds(ids: unknown): Spread | null {
  if (!Array.isArray(ids) || ids.length !== 3) return null;
  const cards = ids.map((id) => DECK.find((card) => card.id === id));
  if (cards.some((card) => !card)) return null;
  if (new Set(ids).size !== 3) return null;
  return cards as Spread;
}
