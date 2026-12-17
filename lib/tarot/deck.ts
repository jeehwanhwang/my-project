export type Card = {
  /** 0–21. 메이저 아르카나 번호이자 public/cards/NN.jpg 파일 이름 */
  id: number;
  numeral: string;
  name: string;
  englishName: string;
};

export const DECK: readonly Card[] = [
  [0, "0", "바보", "The Fool"],
  [1, "I", "마법사", "The Magician"],
  [2, "II", "여사제", "The High Priestess"],
  [3, "III", "여황제", "The Empress"],
  [4, "IV", "황제", "The Emperor"],
  [5, "V", "교황", "The Hierophant"],
  [6, "VI", "연인", "The Lovers"],
  [7, "VII", "전차", "The Chariot"],
  [8, "VIII", "힘", "Strength"],
  [9, "IX", "은둔자", "The Hermit"],
  [10, "X", "운명의 수레바퀴", "Wheel of Fortune"],
  [11, "XI", "정의", "Justice"],
  [12, "XII", "매달린 사람", "The Hanged Man"],
  [13, "XIII", "죽음", "Death"],
  [14, "XIV", "절제", "Temperance"],
  [15, "XV", "악마", "The Devil"],
  [16, "XVI", "탑", "The Tower"],
  [17, "XVII", "별", "The Star"],
  [18, "XVIII", "달", "The Moon"],
  [19, "XIX", "태양", "The Sun"],
  [20, "XX", "심판", "Judgement"],
  [21, "XXI", "세계", "The World"],
].map(([id, numeral, name, englishName]) => ({
  id: id as number,
  numeral: numeral as string,
  name: name as string,
  englishName: englishName as string,
}));

export const SLOTS = ["과거", "현재", "미래"] as const;
export type Slot = (typeof SLOTS)[number];

export function cardImagePath(card: Card): string {
  return `/cards/${String(card.id).padStart(2, "0")}.jpg`;
}
