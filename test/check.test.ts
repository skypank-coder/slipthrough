import { describe, expect, it } from "vitest";
import { parseQuiz, type Question } from "../src/engine/parse";
import { askNext, diagnose, fix, run } from "../src/engine/check";
import { idea, truth } from "../src/engine/rules";
const quiz = (s: string) => parseQuiz(s.replace(/; /g, "\n")).map((p) => { if (!p.ok) throw new Error(p.text + p.why); return p.q; }) as Question[];
const SETS: Record<string, string> = {
  decimals: "0.52 or 0.3; 0.875 or 0.6; 0.25 or 0.1; 0.64 or 0.5; 0.91 or 0.4",
  book: "3/5 or 5/8; 1/6 or 2/7; 3/4 or 5/6; 7/9 or 11/12",
  sums: "1/5 + 2/5; 3/7 + 1/7; 5/8 - 2/8; 2/9 + 4/9; 1/2 + 1/4",
  subtraction: "58 - 23; 67 - 41; 89 - 35; 76 - 52; 95 - 60",
  negatives: "-4 + (-8); -36 + (-9); -14 + (-20); -5 + (-3); -2 + (-7)",
  order: "4 × 3 + 2; 10 + 5 - 3; 2² + 6; 8 ÷ 2 + 1; 7 × 2 - 4",
  percent: "10% of 80; 10% of 50; 50% of 100; 10% of 200; 20% of 100",
};
describe("checking a quiz", () => {
  it("lets longer is bigger through the easy decimals quiz", () => { const l = run(quiz(SETS.decimals), .8).find((x) => x.idea.id === "longer")!; expect([l.score, l.of, l.passes]).toEqual([5, 5, true]); });
  it("lets bigger numbers through the first four textbook questions", () => expect(run(quiz(SETS.book), .8).find((x) => x.idea.id === "bignum")!.score).toBe(4));
  it("finds no hole in the fraction sums", () => expect(run(quiz(SETS.sums), .8).some((l) => l.passes)).toBe(false));
  it.each(Object.keys(SETS).filter((k) => k !== "sums"))("fixes %s so nothing passes", (k) => {
    const qs = quiz(SETS[k]); expect(run(qs, .8).some((l) => l.passes)).toBe(true); const f = fix(qs, .8);
    console.log(k, f.swaps.map((s) => `${s.at + 1}: ${s.from.text} -> ${s.to.text}`).join(" | ")); expect(f.done).toBe(true); expect(f.quiz.length).toBe(qs.length); expect(f.swaps.length).toBeLessThanOrEqual(4);
  });
});
describe("one student", () => {
  const qs = quiz(SETS.decimals), all = qs.map(truth);
  it("full marks still fit a wrong idea", () => { const d = diagnose(qs, all).filter((f) => f.same === f.of).map((f) => f.idea?.id ?? "understands"); expect(d).toContain("longer"); expect(d).toContain("understands"); });
  it("asks a question that separates them", () => { const n = askNext("decimals", qs, [null, idea("longer")])!; expect(idea("longer").answer(n)).not.toBe(truth(n)); });
});
