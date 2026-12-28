// Do students who understand still pass after a fix, and do the others stop passing? Usage: npm run simulate
import { writeFileSync } from "node:fs";
import { SAMPLES } from "../src/samples";
import { parseQuiz, type Question } from "../src/engine/parse";
import { diagnose, fix, run } from "../src/engine/check";
import { ideasFor, truth, write, type Idea } from "../src/engine/rules";
let seed = 20261229; const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const EACH = 2000, SLIP = 0.05, PASS = 0.8;
const sit = (qs: Question[], d: Idea | null) => qs.map((q) => { const a = d ? write(d, q) : truth(q); if (rnd() >= SLIP) return a; return a === truth(q) ? "slip" : truth(q); });
const passes = (qs: Question[], a: string[]) => a.filter((x, i) => x === truth(qs[i])).length / qs.length >= PASS - 1e-9;
/** Counts only when the right idea is the single best match. */
const named = (qs: Question[], a: string[], d: Idea) => { const f = diagnose(qs, a), top = f[0]; return f.filter((x) => x.same === top.same).length === 1 && top.idea?.id === d.id; };
const T = { ub: 0, ua: 0, un: 0, wb: 0, wa: 0, nb: 0, na: 0, wn: 0 };
for (const s of SAMPLES) {
  const qs = parseQuiz(s.lines.join("\n")).flatMap((p) => (p.ok ? [p.q] : [])), f = fix(qs, PASS), bad = run(qs, PASS).filter((l) => l.passes).map((l) => l.idea);
  for (let i = 0; i < EACH; i++) { T.un++; T.ub += +passes(qs, sit(qs, null)); T.ua += +passes(f.quiz, sit(f.quiz, null)); }
  for (const d of bad) for (let i = 0; i < EACH; i++) { const b = sit(qs, d), a = sit(f.quiz, d); T.wn++; T.wb += +passes(qs, b); T.wa += +passes(f.quiz, a); T.nb += +named(qs, b, d); T.na += +named(f.quiz, a, d); }
  console.log(s.id, bad.map((d) => d.id).join(","), "| swaps", f.swaps.length, "done", f.done, "| ideas", ideasFor(qs[0].topic).length);
}
const out = { each: EACH, slip: SLIP, understandBefore: T.ub / T.un, understandAfter: T.ua / T.un, wrongBefore: T.wb / T.wn, wrongAfter: T.wa / T.wn, namedBefore: T.nb / T.wn, namedAfter: T.na / T.wn };
console.log(out); writeFileSync("research/simulation.json", JSON.stringify(out, null, 1));
