// Runs every exercise set of one open textbook through the checker. Usage: npm run audit:book
import { writeFileSync } from "node:fs";
import book from "./textbook.json";
import { parseLine, type Question } from "../src/engine/parse";
import { fix, run } from "../src/engine/check";
const PASS = 0.8, rows: any[] = [];
for (const s of book as { section: string; set: string; lines: string[] }[]) {
  const qs = s.lines.map(parseLine).filter((p) => p.ok).map((p) => (p as { q: Question }).q);
  for (const topic of [...new Set(qs.map((q) => q.topic))]) {
    const t = qs.filter((q) => q.topic === topic); if (t.length < 3) continue;
    const lanes = run(t, PASS), pass = lanes.filter((l) => l.passes); const f = pass.length ? fix(t, PASS) : null;
    rows.push({ section: s.section, set: s.set, topic, questions: t.length, ideas: lanes.length, passing: pass.map((l) => ({ id: l.idea.id, score: `${l.score}/${l.of}` })), swaps: f?.swaps.length ?? 0, fixed: f ? f.done : true, texts: t.map((q) => q.text) });
  }
}
const holes = rows.filter((r) => r.passing.length), full = rows.filter((r) => r.passing.some((p: any) => p.score.split("/")[0] === p.score.split("/")[1]));
for (const r of rows) console.log(`${r.passing.length ? "HOLE" : "ok  "} ${r.section} | ${r.set} | ${r.topic} | ${r.questions}q | ${r.passing.map((p: any) => p.id + " " + p.score).join(", ")} ${r.passing.length ? `| swaps ${r.swaps} fixed ${r.fixed}` : ""}`);
const sum = { passMark: PASS, sets: rows.length, questions: rows.reduce((a, r) => a + r.questions, 0), withHole: holes.length, withFullMarks: full.length, fixed: holes.filter((r) => r.fixed).length, swaps: holes.map((r) => r.swaps) };
console.log(JSON.stringify(sum)); writeFileSync("research/results.json", JSON.stringify({ summary: sum, rows }, null, 1));
