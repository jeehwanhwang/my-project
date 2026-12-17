// 위키미디어 커먼스에서 메이저 아르카나 22장의 퍼블릭 도메인 스캔을 내려받고
// 파일별 출처와 라이선스를 public/cards/SOURCES.md에 기록한다.
// 실행: bun scripts/fetch-card-images.ts
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const API = "https://commons.wikimedia.org/w/api.php";
const UA = "tarot-app-dev/1.0";
const outDir = path.join(import.meta.dirname, "..", "public", "cards");

const NAMES = [
  "00 Fool", "01 Magician", "02 High Priestess", "03 Empress", "04 Emperor",
  "05 Hierophant", "06 Lovers", "07 Chariot", "08 Strength", "09 Hermit",
  "10 Wheel of Fortune", "11 Justice", "12 Hanged Man", "13 Death",
  "14 Temperance", "15 Devil", "16 Tower", "17 Star", "18 Moon", "19 Sun",
  "20 Judgement", "21 World",
];

type Info = {
  url: string;
  descriptionurl: string;
  width: number;
  height: number;
  extmetadata: Record<string, { value: string }>;
};

await mkdir(outDir, { recursive: true });
const rows: string[] = [];
for (const n of NAMES) {
  const title = `File:RWS Tarot ${n}.jpg`;
  const q = new URLSearchParams({
    action: "query", titles: title, prop: "imageinfo",
    iiprop: "url|size|extmetadata", format: "json",
  });
  let json: { query: { pages: Record<string, { imageinfo?: Info[] }> } } | undefined;
  for (let attempt = 1; attempt <= 6 && !json; attempt++) {
    const res = await fetch(`${API}?${q}`, { headers: { "User-Agent": UA } });
    try {
      json = await res.json();
    } catch {
      await new Promise((r) => setTimeout(r, 5000 * attempt));
    }
  }
  if (!json) throw new Error(`${title}: 메타데이터 조회 실패`);
  const page = Object.values(json.query.pages)[0];
  const info = page.imageinfo?.[0];
  if (!info) throw new Error(`${title}: 파일을 찾지 못했습니다`);
  const license = info.extmetadata.LicenseShortName?.value ?? "?";
  if (!/public domain/i.test(license)) throw new Error(`${title}: 라이선스 ${license}`);
  const id = n.slice(0, 2);
  const file = path.join(outDir, `${id}.jpg`);
  if (!existsSync(file)) {
    let buf: Buffer | undefined;
    for (let attempt = 1; attempt <= 6 && !buf; attempt++) {
      const img = await fetch(info.url, { headers: { "User-Agent": UA } });
      if (img.ok) buf = Buffer.from(await img.arrayBuffer());
      else await new Promise((r) => setTimeout(r, 5000 * attempt));
    }
    if (!buf) throw new Error(`${title}: 내려받기 실패`);
    await writeFile(file, buf);
    await new Promise((r) => setTimeout(r, 3000));
  }
  rows.push(`| ${id}.jpg | ${info.descriptionurl} | ${license} | ${info.width}×${info.height} |`);
  console.log(id, license);
}
await writeFile(
  path.join(outDir, "SOURCES.md"),
  [
    "# 카드 그림 출처",
    "",
    "위키미디어 커먼스의 라이더-웨이트-스미스 덱(Pamela Colman Smith 그림, 1909–1910년 William Rider & Son 초판) 스캔입니다.",
    "화가가 1951년에 사망해 한국과 미국에서 퍼블릭 도메인이며, 커먼스의 라이선스 표시도 Public domain입니다.",
    "`scripts/fetch-card-images.ts`가 내려받고 이 표를 만듭니다.",
    "",
    "| 파일 | 커먼스 페이지(작성자·이력 확인) | 라이선스 표시 | 크기(px) |",
    "| --- | --- | --- | --- |",
    ...rows,
    "",
  ].join("\n"),
);
