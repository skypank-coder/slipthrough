import { readNumber, show } from "./num";
import type { Question } from "./parse";
export function norm(q: Question, typed: string): string | null {
  const t = typed.trim(); if (!t) return null;
  if (q.kind === "compare") {
    if (q.nums.length === 2) return t;
    const v = t.split(/[,<;]+/).map((x) => readNumber(x)?.text).filter(Boolean); return v.length === q.nums.length ? v.join(" < ") : t;
  }
  const n = readNumber(t.replace(/^\+/, "")); if (!n) return t;
  if (q.topic === "fraction-sums") { const { n: a, d } = n.val; return d === 1 ? show(n.val) : `${a < 0 ? "−" : ""}${Math.abs(a)}/${d}`; }
  return show(n.val);
}
