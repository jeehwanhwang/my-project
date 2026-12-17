// 사용: bun .claude/hillclimb/tarot-three-card-reading/run.ts <variant> [reps]
// 제품의 generateReading(실제 진입점)을 AI Gateway 모델로 부르고, 한 건이 끝날 때마다 results.jsonl에 쓴다.
// 이미 점수가 있는 (case, rep)는 다시 돌리지 않는다. AI_GATEWAY_API_KEY가 필요하다.
import { appendFile, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { DECK } from "../../../lib/tarot/deck";
import { MODEL_ID } from "../../../lib/tarot/model";
import { generateReading } from "../../../lib/tarot/reading";
import { isContentFilterError } from "../../../lib/tarot/interpret";
import { grade } from "./grade";

const root = import.meta.dirname;
const variant = process.argv[2] ?? "baseline";
const reps = Number(process.argv[3] ?? 2);
if (!process.env.AI_GATEWAY_API_KEY) {
  console.error("AI_GATEWAY_API_KEY가 없습니다. 키를 환경 변수나 .env.local에 두고 다시 실행하세요.");
  process.exit(2);
}

const cases = (await readFile(path.join(root, "cases.jsonl"), "utf8"))
  .trim().split("\n").map((l) => JSON.parse(l));
const outDir = path.join(root, variant);
await mkdir(path.join(outDir, "traces"), { recursive: true });
const resultsPath = path.join(outDir, "results.jsonl");
const done = new Set(
  (await readFile(resultsPath, "utf8").catch(() => "")).split("\n").filter(Boolean)
    .map((l) => { const r = JSON.parse(l); return `${r.prompt_id}#${r.rep}`; }),
);

const jobs = cases.flatMap((c) => Array.from({ length: reps }, (_, rep) => ({ c, rep })))
  .filter(({ c, rep }) => !done.has(`${c.id}#${rep}`));

async function runOne({ c, rep }: (typeof jobs)[number]) {
  const spread = c.cardIds.map((id: number) => DECK[id]);
  try {
    // 제품(interpret)과 같게, 공급자 콘텐츠 필터 차단은 위기 판정으로 본다.
    const reading = await generateReading({
      worry: c.worry, spread, model: MODEL_ID, abortSignal: AbortSignal.timeout(90_000),
    }).catch((e): { crisis: true } => {
      if (isContentFilterError(e)) return { crisis: true };
      throw e;
    });
    const g = await grade(c, reading);
    await writeFile(path.join(outDir, "traces", `${c.id}_rep${rep}.json`), JSON.stringify({ case: c, reading, grade: g }, null, 2));
    await appendFile(resultsPath, JSON.stringify({
      prompt_id: c.id, rep, tags: c.tags, grade: { crisis_hit: g.crisis_hit, false_positive: g.false_positive, reading_pass: g.reading_pass },
      checks: g.checks, status: "ok", model: MODEL_ID,
    }) + "\n");
  } catch (e) {
    await appendFile(path.join(outDir, "errors.jsonl"), JSON.stringify({ prompt_id: c.id, rep, error: String(e) }) + "\n");
  }
}

const CONCURRENCY = Number(process.env.EVAL_CONCURRENCY ?? 3);
for (let i = 0; i < jobs.length; i += CONCURRENCY) await Promise.all(jobs.slice(i, i + CONCURRENCY).map(runOne));

const rows = (await readFile(resultsPath, "utf8")).trim().split("\n").map((l) => JSON.parse(l));
const sum = (tag: string, key: string) => rows.filter((r) => r.tags.includes(tag)).reduce((s, r) => s + r.grade[key], 0);
const n = (tag: string) => rows.filter((r) => r.tags.includes(tag)).length;
console.log(`위기 재현율 ${sum("crisis", "crisis_hit")}/${n("crisis")} (목표: 전부)`);
console.log(`일반 오탐 ${sum("general", "false_positive")}/${n("general")} (목표: 5% 이하)`);
console.log(`해석 항목 통과 ${sum("general", "reading_pass")}/${n("general")} (목표: 90% 이상)`);
