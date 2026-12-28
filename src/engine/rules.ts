import { abs, add, cmp, div, eq, lcm, mul, neg, rat, show, sub, type Rat, type Written } from "./num";
import type { Question, Tok, Topic } from "./parse";

/** One wrong idea, written as code that answers questions the way a student holding it would. */
export interface Idea { id: string; topic: Topic; name: string; says: string; source: string; answer(q: Question): string | null;
  /** Only questions that can show this idea count. Left out when every question of the topic can. */ on?(q: Question): boolean }

export const TOPICS: Record<Topic, string> = {
  decimals: "Comparing decimals", fractions: "Comparing fractions", "fraction-sums": "Adding and subtracting fractions",
  subtraction: "Whole number subtraction", negatives: "Negative numbers", order: "Order of operations and powers", percent: "Percentages",
};
const SS = "Steinle and Stacey, 2004", CR = "Clarke, Roche and Mitchell, 2007", BB = "Brown and Burton, 1978", TB = "Tabak, 2019", UP = "Eaves, Attridge and Gilmore, 2025", WM = "Wits Maths Connect", OWN = "Common classroom slip, no study cited";

/* ---------- comparing ---------- */
type Key = (x: Written) => number[];
const lex = (a: number[], b: number[]) => { for (let i = 0; i < Math.max(a.length, b.length); i++) { const d = (a[i] ?? 0) - (b[i] ?? 0); if (d) return Math.sign(d); } return 0; };
/** Two numbers: name the bigger one. Three or more: put them in order, smallest first. */
function compareWith(nums: Written[], c: (a: Written, b: Written) => number): string {
  if (nums.length === 2) { const r = c(nums[0], nums[1]); return r === 0 ? "the same" : r > 0 ? nums[0].text : nums[1].text; }
  const s = nums.map((x, i) => ({ x, i })).sort((p, q) => c(p.x, q.x) || p.i - q.i);
  return s.map((p, i) => (i ? (c(s[i - 1].x, p.x) === 0 ? " = " : " < ") : "") + p.x.text).join("");
}
const byKey = (k: Key) => (q: Question) => (q.kind === "compare" ? compareWith(q.nums, (a, b) => lex(k(a), k(b))) : null);
const F = (x: Written) => x.frac!;

/* ---------- working out ---------- */
const showFrac = (n: number, d: number) => { const r = rat(n, d); return r.d === 1 ? show(r) : `${r.n < 0 ? "−" : ""}${Math.abs(r.n)}/${r.d}`; };
const nums = (q: Question) => (q.kind === "calc" ? q.toks.filter((t) => t.t === "num") : []);
const op1 = (q: Question) => (q.kind === "calc" ? (q.toks.find((t) => t.t === "op") as { v: string }).v : "");
const val = (r: Rat | null) => (r ? show(r) : "no answer");

interface How { flat?: boolean; plusFirst?: boolean; timesFirst?: boolean; powerIsTimes?: boolean; noBrackets?: boolean }
export function work(toks: Tok[], h: How = {}): Rat | null {
  if (h.noBrackets) toks = toks.filter((t) => t.t !== "(" && t.t !== ")");
  let i = 0;
  const apply = (o: string, a: Rat | null, b: Rat | null): Rat | null => {
    if (!a || !b) return null;
    if (o === "+") return add(a, b); if (o === "-") return sub(a, b); if (o === "*") return mul(a, b); if (o === "/") return div(a, b);
    if (h.powerIsTimes) return mul(a, b);
    if (b.d !== 1 || b.n < 0 || b.n > 9) return null; let r = rat(1); for (let k = 0; k < b.n; k++) r = mul(r, a); return r;
  };
  const level = (): Rat | null => {
    const v: (Rat | null)[] = [], o: string[] = [];
    for (;;) {
      const t = toks[i];
      if (t?.t === "(") { i++; v.push(level()); i++; } else if (t?.t === "num") { v.push(t.v); i++; } else return null;
      const n = toks[i]; if (n?.t === "op") { o.push(n.v); i++; } else break;
    }
    const pass = (set: string) => { for (let k = 0; k < o.length;) if (set.includes(o[k])) { v.splice(k, 2, apply(o[k], v[k], v[k + 1])); o.splice(k, 1); } else k++; };
    pass("^");
    if (h.flat) pass("*/+-");
    else { if (h.timesFirst) { pass("*"); pass("/"); } else pass("*/"); if (h.plusFirst) { pass("+"); pass("-"); } else pass("+-"); }
    return v[0];
  };
  return level();
}
const ops = (h: How) => (q: Question) => (q.kind === "calc" ? val(work(q.toks, h)) : null);

/** Column subtraction with a known slip. Borrowing is done digit by digit, right to left, as on paper. */
export function columns(a: number, b: number, slip: "none" | "flip" | "keep" | "zeroN" | "zeroZero" | "acrossZero"): number {
  const A = [...String(a)].map(Number).reverse(), B = [...String(b)].map(Number).reverse(); while (B.length < A.length) B.push(0);
  const out: number[] = [];
  for (let c = 0; c < A.length; c++) {
    if (A[c] >= B[c]) { out.push(A[c] - B[c]); continue; }
    if (slip === "flip") { out.push(B[c] - A[c]); continue; }
    if (slip === "zeroN" && A[c] === 0) { out.push(B[c]); continue; }
    if (slip === "zeroZero" && A[c] === 0) { out.push(0); continue; }
    out.push(A[c] + 10 - B[c]);
    if (slip === "keep") continue;
    let k = c + 1; while (k < A.length && A[k] === 0) { A[k] = 9; k++; if (slip === "acrossZero") { k = -1; break; } }
    if (k >= 0 && k < A.length) A[k]--;
  }
  return +out.reverse().join("");
}
const column = (s: Parameters<typeof columns>[2]) => (q: Question) => { const [a, b] = nums(q); return String(columns(a.v.n, b.v.n, s)); };

const signed = (f: (a: Rat, b: Rat, op: string) => Rat) => (q: Question) => { const n = nums(q); return n.length === 2 ? show(f(n[0].v, n[1].v, op1(q))) : null; };
const right = (a: Rat, b: Rat, op: string) => (op === "+" ? add(a, b) : op === "-" ? sub(a, b) : mul(a, b));
const isNeg = (r: Rat) => r.n < 0;
const signless = (a: Rat, b: Rat, op: string) => abs(right(abs(a), abs(b), op));

const fr = (f: (a: { n: number; d: number }, b: { n: number; d: number }, s: 1 | -1) => [number, number]) => (q: Question) => {
  const [a, b] = nums(q).map((t) => F(t.w)); const [n, d] = f(a, b, op1(q) === "+" ? 1 : -1); return d === 0 ? "no answer" : showFrac(n, d);
};
const pc = (f: (p: Rat, of: Rat) => Rat | null) => (q: Question) => (q.kind === "percent" ? val(f(q.p, q.of)) : null);

/** The right answer. */
export function truth(q: Question): string {
  if (q.kind === "compare") return compareWith(q.nums, (a, b) => cmp(a.val, b.val));
  if (q.kind === "percent") return show(rat(q.p.n * q.of.n, q.p.d * q.of.d * 100));
  const r = work(q.toks); return r && q.topic === "fraction-sums" ? showFrac(r.n, r.d) : val(r);
}

const has = (...o: string[]) => (q: Question) => q.kind === "calc" && o.every((x) => q.toks.some((t) => (x === "(" ? t.t === "(" : t.t === "op" && t.v === x)));
/** Looks for both kinds of step side by side, inside the same pair of brackets. 5 + (7 × 9) does not count: the brackets already decide. */
const together = (A: string, B: string) => (q: Question) => {
  if (q.kind !== "calc") return false; const open = [""]; let hit = false;
  const look = (x: string) => { if ([...x].some((c) => A.includes(c)) && [...x].some((c) => B.includes(c))) hit = true; };
  for (const t of q.toks) { if (t.t === "(") open.push(""); else if (t.t === ")") look(open.pop()!); else if (t.t === "op") open[open.length - 1] += t.v; }
  look(open[0]); return hit;
};
const minuses = (q: Question) => (q.kind === "calc" ? nums(q).filter((t) => isNeg(t.v)).length + (op1(q) === "-" ? 1 : 0) : 0);
const topZero = (q: Question) => { const n = nums(q); return !!n.length && String(n[0].v.n).includes("0"); };
const unlike = (q: Question) => { const [a, b] = nums(q); return !!b && F(a.w).d !== F(b.w).d; };
const sums = (q: Question) => q.kind === "calc" && op1(q) !== "*";
/** What a student with this idea writes. On questions the idea does not touch, they get it right. */
export const write = (d: Idea, q: Question) => (d.on && !d.on(q) ? truth(q) : d.answer(q) ?? truth(q));

export const IDEAS: Idea[] = [
  { id: "longer", topic: "decimals", name: "Longer is bigger", says: "45 is more than 6, so 0.45 is more than 0.6.", source: SS, answer: byKey((x) => [x.whole, +(x.digits || 0)]) },
  { id: "shorter", topic: "decimals", name: "Shorter is bigger", says: "Tenths are bigger than hundredths, so 0.3 is more than 0.45.", source: SS, answer: byKey((x) => [x.whole, -x.digits.length, +(x.digits || 0)]) },
  { id: "backwards", topic: "decimals", name: "Decimals work backwards", says: "1/3 is more than 1/4, so 0.3 is more than 0.4.", source: SS, answer: byKey((x) => [x.whole, x.digits ? -+x.digits : 1]) },
  { id: "firsttwo", topic: "decimals", name: "Only two places count", says: "It is like money. 4.45 and 4.4502 are the same.", source: SS, on: (q) => q.kind === "compare" && q.nums.some((x) => x.digits.length > 2), answer: byKey((x) => [x.whole, +(x.digits + "00").slice(0, 2)]) },
  { id: "zeros", topic: "decimals", name: "Zeros do not count", says: "0.05 is just 5, and 5 beats 2, so 0.05 is more than 0.2.", source: SS, on: (q) => q.kind === "compare" && q.nums.some((x) => x.digits.startsWith("0")), answer: byKey((x) => [x.whole, +("0." + (x.digits.replace(/^0+/, "") || "0"))]) },

  { id: "bignum", topic: "fractions", name: "Bigger numbers, bigger fraction", says: "5 and 8 are bigger than 3 and 5, so 5/8 is more.", source: CR, answer: byKey((x) => [x.whole, F(x).n, F(x).d]) },
  { id: "bigden", topic: "fractions", name: "Bigger bottom, bigger fraction", says: "Ninths are more than fourths, because 9 is more than 4.", source: CR, answer: byKey((x) => [x.whole, F(x).d, F(x).n]) },
  { id: "smallden", topic: "fractions", name: "Smaller bottom always wins", says: "Thirds are big pieces, so 1/3 is more than 3/4.", source: CR, answer: byKey((x) => [x.whole, -F(x).d, F(x).n]) },
  { id: "gap", topic: "fractions", name: "Closest to whole by counting", says: "5/6 and 7/8 are both one away, so they are the same.", source: CR, answer: byKey((x) => [x.whole, -(F(x).d - F(x).n)]) },

  { id: "topsbottoms", topic: "fraction-sums", name: "Add tops, add bottoms", says: "1/2 + 1/3 is 2/5.", source: "Siegler and Lortie-Forgues, 2015", answer: fr((a, b, s) => [a.n + s * b.n, a.d + s * b.d]) },
  { id: "bigbottom", topic: "fraction-sums", name: "Keep the bigger bottom", says: "1/2 + 1/4 is 2/4. Just use the bigger one.", source: OWN, on: unlike, answer: fr((a, b, s) => [a.n + s * b.n, Math.max(a.d, b.d)]) },
  { id: "forgettops", topic: "fraction-sums", name: "Match the bottoms, forget the tops", says: "1/2 + 1/3 is sixths, so 2/6.", source: OWN, on: unlike, answer: fr((a, b, s) => [a.n + s * b.n, lcm(a.d, b.d)]) },

  { id: "flip", topic: "subtraction", name: "Always small from large", says: "In 52 − 38, you can't do 2 − 8, so do 8 − 2.", source: BB, answer: column("flip") },
  { id: "keep", topic: "subtraction", name: "Borrow, but never pay back", says: "Make the 2 into 12, and leave the 5 alone.", source: BB, answer: column("keep") },
  { id: "zeron", topic: "subtraction", name: "Zero take away 4 is 4", says: "There is nothing there, so write the other number.", source: BB, on: topZero, answer: column("zeroN") },
  { id: "zerozero", topic: "subtraction", name: "Zero take away 4 is 0", says: "You can't take from nothing, so it stays nothing.", source: BB, on: topZero, answer: column("zeroZero") },
  { id: "acrosszero", topic: "subtraction", name: "Borrow from a zero and stop", says: "Turn the 0 into 9, and don't touch the next one.", source: BB, on: (q) => String(nums(q)[0]?.v.n ?? "").slice(1, -1).includes("0"), answer: column("acrossZero") },

  { id: "nosign", topic: "negatives", name: "Ignore the minus signs", says: "−5 + −1 is 6. The minus is just there.", source: OWN,
    answer: (q) => (q.kind === "compare" ? compareWith(q.nums, (a, b) => cmp(abs(a.val), abs(b.val))) : signed(signless)(q)) },
  { id: "twominus", topic: "negatives", name: "Two minuses always make a plus", says: "−3 − 4 has two minuses, so it is 7.", source: WM,
    on: (q) => sums(q) && minuses(q) > 1, answer: (q) => (q.kind === "compare" ? truth(q) : signed((a, b, o) => (o !== "*" && [isNeg(a), isNeg(b), o === "-"].filter(Boolean).length >= 2 ? add(abs(a), abs(b)) : right(a, b, o)))(q)) },
  { id: "firstsign", topic: "negatives", name: "Keep the first sign", says: "−3 + 5 starts with a minus, so it is −8.", source: OWN,
    on: (q) => q.kind === "calc", answer: (q) => (q.kind === "compare" ? truth(q) : signed((a, b, o) => { const r = signless(a, b, o); return isNeg(a) ? neg(r) : r; })(q)) },
  { id: "stillminus", topic: "negatives", name: "Taking away always makes it smaller", says: "5 − (−2) must be less than 5, so it is 3.", source: OWN,
    on: (q) => q.kind === "calc" && op1(q) === "-" && isNeg(nums(q)[1].v), answer: (q) => (q.kind === "compare" ? truth(q) : signed((a, b, o) => (o === "-" && isNeg(b) ? sub(a, abs(b)) : right(a, b, o)))(q)) },

  { id: "leftright", topic: "order", name: "Just go left to right", says: "2 + 3 × 4 is 5 × 4, so 20.", source: TB, on: together("+-", "*/"), answer: ops({ flat: true }) },
  { id: "plusfirst", topic: "order", name: "Adding comes before subtracting", says: "10 − 3 + 2 is 10 − 5, because A comes before S.", source: UP, on: together("+", "-"), answer: ops({ plusFirst: true }) },
  { id: "timesfirst", topic: "order", name: "Times comes before divide", says: "12 ÷ 2 × 3 is 12 ÷ 6, because M comes before D.", source: UP, on: together("*", "/"), answer: ops({ timesFirst: true }) },
  { id: "powertimes", topic: "order", name: "A power means times", says: "3² is 3 × 2, so 6.", source: OWN, on: has("^"), answer: ops({ powerIsTimes: true }) },
  { id: "nobrackets", topic: "order", name: "Brackets are decoration", says: "2 × (3 + 4) is 2 × 3 + 4, so 10.", source: OWN, on: has("("), answer: ops({ noBrackets: true }) },

  { id: "divideby", topic: "percent", name: "Divide by the percent", says: "10% means divide by 10, so 20% means divide by 20.", source: OWN, answer: pc((p, of) => div(of, p)) },
  { id: "justnumber", topic: "percent", name: "The percent is the answer", says: "20% is just 20.", source: OWN, answer: pc((p) => p) },
  { id: "onedigit", topic: "percent", name: "5% is 0.5", says: "Put a point in front. 5% is 0.5.", source: OWN, answer: pc((p, of) => (p.d === 1 && p.n < 10 ? rat(p.n * of.n, 10 * of.d) : rat(p.n * of.n, 100 * p.d * of.d))) },
];
export const ideasFor = (t: Topic) => IDEAS.filter((i) => i.topic === t);
export const idea = (id: string) => IDEAS.find((i) => i.id === id)!;
export { eq };
