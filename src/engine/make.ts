import { work } from "./rules";
import { parseLine, type Question, type Topic } from "./parse";

const cache = new Map<string, Question[]>();
/** Ordinary questions of about the same size as the ones in the quiz, to pick replacements from. */
export function pool(topic: Topic, like: Question[]): Question[] {
  const big = Math.max(2, ...like.map((q) => (q.kind === "compare" && q.nums[0].frac ? Math.max(...q.nums.map((x) => x.frac!.d)) : 0)));
  const digits = Math.min(4, Math.max(2, ...like.map((q) => (q.kind === "calc" && q.topic === "subtraction" ? Math.max(...q.toks.map((t) => (t.t === "num" ? String(t.v.n).length : 0))) : 0))));
  const id = `${topic}/${big}/${digits}`; const hit = cache.get(id); if (hit) return hit;
  const L: string[] = [];
  if (topic === "decimals") {
    const d = ["0.3", "0.4", "0.5", "0.6", "0.7", "0.8", "0.35", "0.45", "0.08", "0.05", "0.12", "0.62", "0.75", "0.305", "0.408", "0.512", "0.125", "0.07", "0.25", "0.254", "0.2", "0.451"];
    for (const a of d) for (const b of d) if (a !== b) L.push(`${a} or ${b}`);
  } else if (topic === "fractions") {
    const m = Math.min(12, Math.max(6, big)), f: string[] = []; for (let q = 2; q <= m; q++) for (let p = 1; p < q; p++) f.push(`${p}/${q}`);
    for (const a of f) for (const b of f) if (a !== b) L.push(`${a} or ${b}`);
  } else if (topic === "fraction-sums") {
    for (let b = 2; b <= 8; b++) for (let d = 2; d <= 8; d++) for (let a = 1; a < b; a++) for (let c = 1; c < d; c++) for (const o of ["+", "-"]) if (o === "+" || a * d > c * b) L.push(`${a}/${b} ${o} ${c}/${d}`);
  } else if (topic === "subtraction") {
    const lo = 10 ** (digits - 1); let s = 7; const next = () => (s = (s * 48271) % 2147483647);
    for (let i = 0; i < 700; i++) { let a = lo + (next() % (9 * lo)); if (i % 2) { const t = String(a).split(""); t[1 + (next() % (t.length - 1))] = "0"; a = +t.join(""); } const b = Math.floor(lo / 10) + (next() % a); if (b < a && b > 0) L.push(`${a} - ${b}`); }
  } else if (topic === "negatives") {
    for (let a = -9; a <= 9; a++) for (let b = -9; b <= 9; b++) if (a && b && a !== b && (a < 0 || b < 0) && Math.abs(a) !== Math.abs(b)) { const B = b < 0 ? `(${b})` : `${b}`; L.push(`${a} + ${B}`, `${a} - ${B}`); }
  } else if (topic === "order") {
    for (const a of [6, 8, 9, 10, 12, 15, 18, 20, 24]) for (const b of [2, 3, 4, 5]) for (const c of [2, 3, 4, 5]) if (a !== b && b !== c && a !== c) {
      L.push(`${a} + ${b} × ${c}`, `${a} × (${b} + ${c})`, `${a} + ${b} × ${c}^2`, `${b} × ${c}^2`, `${b} × (${a} + ${c}^2)`, `${a} + ${b} × (${c} + 1)`);
      if (a - b > 1) L.push(`${a} - ${b} + ${c}`, `${a} - ${b} + ${c}^2`, `${a} - ${b} + ${c} × ${b + 1}`, `${a} - ${b} + ${c} × (${b} + 1)`);
      if (a % b === 0) L.push(`${a} ÷ ${b} × ${c}`, `${a} ÷ ${b} × ${c}^2`, `${c + 5} + ${a} ÷ ${b} × ${c}`, `${a} ÷ ${b} × (${c} + 1)`);
    }
  } else for (const p of [5, 10, 15, 20, 25, 30, 40, 50, 60, 75, 8, 4, 2]) for (const n of [20, 40, 50, 60, 80, 120, 150, 200, 300, 400]) L.push(`${p}% of ${n}`);
  const seen = new Set<string>(), out: Question[] = [];
  for (const l of L) { const p = parseLine(l); if (p.ok && p.q.topic === topic && !seen.has(p.q.text)) { const t = tidy(p.q); if (t) { seen.add(p.q.text); out.push(p.q); } } }
  cache.set(id, out); return out;
}
/** Keeps replacements friendly: whole number answers for order of operations, no negatives sneaking in. */
function tidy(q: Question): boolean {
  if (q.topic !== "order" || q.kind !== "calc") return true;
  const v = work(q.toks); return !!v && v.d === 1 && v.n >= 0 && v.n <= 200;
}
