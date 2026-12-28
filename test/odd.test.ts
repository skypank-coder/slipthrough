import { expect, it } from "vitest";
import { askNext, diagnose, fix, run, untested } from "../src/engine/check";
import { parseQuiz } from "../src/engine/parse";
import { IDEAS, truth, write } from "../src/engine/rules";
/** Thousands of random, often broken, quizzes. Nothing may crash and no answer may be NaN. */
it("survives anything a teacher might type", () => {
  let s = 5; const r = (n: number) => (s = (s * 48271) % 2147483647) % n;
  const N = ["0", "0.5", "-3", "1/2", "3/0", "12", "100", "0.0", "1 1/2", "999999", "2^9", "(4", "-0", "5²", "7.", "(-4/0)", "x"], O = [" or ", " + ", " - ", " × ", " ÷ ", ", ", "/", "^", " = ", "% of ", " vs ", " "];
  let read = 0;
  for (let i = 0; i < 4000; i++) {
    const text = Array.from({ length: 1 + r(6) }, () => { let q = N[r(N.length)]; for (let k = 0; k < 1 + r(3); k++) q += O[r(O.length)] + N[r(N.length)]; return q; }).join("\n");
    const qs = parseQuiz(text).flatMap((p) => (p.ok ? [p.q] : [])); read += qs.length; if (!qs.length) continue;
    for (const l of run(qs, .8)) for (const c of l.cells) expect(c.right + c.says, text).not.toMatch(/NaN|undefined|Infinity/);
    untested(qs); for (const q of qs) for (const d of IDEAS) if (d.topic === q.topic) write(d, q);
    if (i % 80 === 0) { fix(qs, [.6, .8, 1][r(3)]); diagnose(qs, qs.map(truth)); askNext(qs[0].topic, qs, [null, ...IDEAS.filter((d) => d.topic === qs[0].topic)]); }
  }
  expect(read).toBeGreaterThan(1000);
}, 30000);
