import { readNumber, type Written, type Rat, rat } from "./num";

export type Topic = "decimals" | "fractions" | "fraction-sums" | "subtraction" | "negatives" | "order" | "percent";
export type Tok = { t: "num"; v: Rat; w: Written } | { t: "op"; v: "+" | "-" | "*" | "/" | "^" } | { t: "("; } | { t: ")" };
export type Question =
  | { kind: "compare"; topic: Topic; text: string; nums: Written[] }
  | { kind: "calc"; topic: Topic; text: string; toks: Tok[] }
  | { kind: "percent"; topic: "percent"; text: string; p: Rat; of: Rat; pText: string };
export type Parsed = { ok: true; q: Question } | { ok: false; text: string; why: string };

const SUP: Record<string, string> = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6" };

/** Words around the numbers are allowed: "Which is bigger, 0.4 or 0.35?" reads the same as "0.4 or 0.35". */
export function parseLine(line: string): Parsed {
  const raw = line.trim();
  let s = raw.replace(/^\s*(?:q(?:uestion)?\s*)?\d{1,2}\s*[).:]\s+/i, "");
  s = s.replace(/[−–]/g, "-").replace(/[⁰¹²³⁴⁵⁶]+/g, (x) => "^" + [...x].map((c) => SUP[c]).join("")).replace(/(\d),(?=\d{3}\b)/g, "$1");
  const bad = (why: string): Parsed => ({ ok: false, text: raw, why });
  if (!/\d/.test(s)) return bad("There are no numbers in this line.");

  let m = /(\d+(?:\.\d+)?)\s*(?:%|per\s?cent)\s*of\s*\$?(\d+(?:\.\d+)?)/i.exec(s);
  if (m) {
    const p = readNumber(m[1])!, of = readNumber(m[2])!;
    return { ok: true, q: { kind: "percent", topic: "percent", text: `${p.text}% of ${of.text}`, p: p.val, of: of.val, pText: p.text } };
  }

  s = s.replace(/\?+\s*$/, "").replace(/=\s*(?:_+|\.{2,}|☐|□)?\s*$/, "").trim();
  const wordy = /(bigger|larger|greater|smaller|less|compare|order|circle|which|largest|smallest|greatest)/i.test(s);
  const lead = s.replace(/^[a-z][^\d(-]*[:,]?\s*/i, "");
  const parts = lead.split(/\s*(?:\bor\b|\bvs\.?\b|\band\b|_{1,}|☐|□|;|,)\s*/i).map((x) => x.replace(/[.?]+$/, "").trim()).filter(Boolean);
  if (parts.length >= 2 && parts.length <= 5) {
    const nums = parts.map(readNumber);
    if (nums.every(Boolean)) {
      const ns = nums as Written[];
      const topic: Topic = ns.some((x) => x.neg) ? "negatives" : ns.some((x) => x.frac) ? "fractions" : ns.some((x) => x.digits) ? "decimals" : "order";
      if (topic === "order") return bad("Comparing plain whole numbers is not covered yet.");
      if (topic === "fractions" && !ns.every((x) => x.frac)) return bad("Mixing fractions with other numbers is not covered yet.");
      return { ok: true, q: { kind: "compare", topic, text: ns.map((x) => x.text).join(ns.length === 2 ? " or " : ", "), nums: ns } };
    }
  }
  if (wordy) return bad("I could not read the numbers to compare.");

  const toks = lex(s.replace(/^(?:work out|calculate|find|what is|evaluate|simplify|solve)\s*:?\s*/i, ""));
  if (!toks) return bad("This kind of question is not covered yet.");
  const ops = toks.filter((t) => t.t === "op"), nums = toks.filter((t) => t.t === "num");
  if (!ops.length) return bad("There is nothing to work out here.");
  const text = pretty(toks), one = ops.length === 1 && nums.length === 2, [a, b] = nums.map((t) => t.w), op = ops[0].v;
  const hasFrac = nums.some((t) => t.w.frac), hasNeg = nums.some((t) => t.w.neg);
  let topic: Topic;
  if (hasFrac) {
    if (!one || (op !== "+" && op !== "-") || hasNeg || !a.frac || !b.frac || a.whole || b.whole) return bad("Only adding or subtracting two simple fractions is covered.");
    topic = "fraction-sums";
  } else if (hasNeg || (one && op === "-" && b.val.n * a.val.d > a.val.n * b.val.d)) {
    if (!one || op === "^" || op === "/") return bad("With negative numbers, only one plus, minus or times is covered.");
    topic = "negatives";
  } else if (one && op === "-") {
    if (a.digits || b.digits) return bad("Subtracting decimals is not covered yet.");
    topic = "subtraction";
  } else if (ops.length >= 2 || op === "^") topic = "order";
  else return bad("One step sums like this are not covered yet.");
  return { ok: true, q: { kind: "calc", topic, text, toks } };
}

function lex(s: string): Tok[] | null {
  const out: Tok[] = []; let i = 0;
  s = s.replace(/[×·∙]/g, "*").replace(/÷/g, " : ").replace(/(\d)\s*[xX]\s*(?=[\d(])/g, "$1*").replace(/[[{]/g, "(").replace(/[\]}]/g, ")");
  while (i < s.length) {
    const c = s[i], prev = out[out.length - 1];
    if (/\s/.test(c)) { i++; continue; }
    const start = !prev || prev.t === "op" || prev.t === "(";
    const m = /^(\d+\/\d+|\d*\.\d+|\d+)/.exec(s.slice(i));
    if (m) {
      if (prev && (prev.t === ")" || prev.t === "num")) { if (prev.t === "num") return null; out.push({ t: "op", v: "*" }); }
      const w = readNumber(m[1]); if (!w) return null; out.push({ t: "num", v: w.val, w }); i += m[1].length; continue;
    }
    if (c === "-" && start) {
      const k = /^-\s*(\d+\/\d+|\d*\.\d+|\d+)/.exec(s.slice(i)); if (!k) return null;
      const w = readNumber("-" + k[1]); if (!w) return null; out.push({ t: "num", v: w.val, w }); i += k[0].length; continue;
    }
    if (c === "(") {
      // (-4) is a number in brackets, not a step to do first.
      const k = /^\(\s*(-\s*(?:\d+\/\d+|\d*\.\d+|\d+))\s*\)/.exec(s.slice(i));
      if (prev && (prev.t === "num" || prev.t === ")")) out.push({ t: "op", v: "*" });
      if (k) { const w = readNumber(k[1].replace(/\s/g, "")); if (!w) return null; out.push({ t: "num", v: w.val, w }); i += k[0].length; continue; }
      out.push({ t: "(" }); i++; continue;
    }
    if (c === ")") { if (!prev || prev.t === "op" || prev.t === "(") return null; out.push({ t: ")" }); i++; continue; }
    const op = ({ "+": "+", "-": "-", "*": "*", ":": "/", "/": "/", "^": "^" } as const)[c as "+"];
    if (!op || start) return null;
    out.push({ t: "op", v: op }); i++;
  }
  let depth = 0; for (const t of out) { if (t.t === "(") depth++; if (t.t === ")") depth--; if (depth < 0) return null; }
  const last = out[out.length - 1]; return depth || !last || last.t === "op" ? null : out;
}

export function pretty(toks: Tok[]): string {
  const S = { "+": " + ", "-": " − ", "*": " × ", "/": " ÷ ", "^": "^" }; let s = "";
  toks.forEach((t, i) => {
    if (t.t === "num") s += t.w.neg && i > 0 && toks[i - 1].t === "op" ? `(${t.w.text})` : t.w.text;
    else s += t.t === "op" ? S[t.v] : t.t;
  });
  return s.replace(/\^(\d+)/g, (_, d: string) => [...d].map((c) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[+c]).join(""));
}
export const parseQuiz = (text: string): Parsed[] => text.split(/\r?\n/).filter((l) => l.trim()).map(parseLine);
export { rat };
