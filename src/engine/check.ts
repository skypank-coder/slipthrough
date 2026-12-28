import { IDEAS, ideasFor, truth, write, type Idea } from "./rules";
import type { Question, Topic } from "./parse";
import { pool } from "./make";

export interface Cell { q: number; right: string; says: string; caught: boolean }
export interface Lane { idea: Idea; cells: Cell[]; score: number; of: number; passes: boolean }

const touches = (d: Idea, q: Question) => q.topic === d.topic && (!d.on || d.on(q));

/** Sends every wrong idea through the questions it applies to and marks it like a normal student. */
export function run(qs: Question[], passMark: number): Lane[] {
  const lanes = IDEAS.map((idea) => {
    const cells = qs.map((q, i) => ({ q, i })).filter(({ q }) => touches(idea, q)).map(({ q, i }) => {
      const right = truth(q), says = write(idea, q); return { q: i, right, says, caught: says !== right };
    });
    const score = cells.filter((c) => !c.caught).length;
    return { idea, cells, score, of: cells.length, passes: cells.length > 0 && score / cells.length >= passMark - 1e-9 };
  });
  return lanes.filter((l) => l.of > 0);
}

/** Ideas from the same topics that no question here could show. */
export const untested = (qs: Question[]): Idea[] => IDEAS.filter((d) => qs.some((q) => q.topic === d.topic) && !qs.some((q) => touches(d, q)));

export interface Swap { at: number; from: Question; to: Question; catches: string[] }
/** Swaps one question at a time until no wrong idea reaches the pass mark. Each step takes the swap that helps most. */
export function fix(qs: Question[], passMark: number): { quiz: Question[]; swaps: Swap[]; done: boolean } {
  const quiz = [...qs], swaps: Swap[] = [];
  for (const topic of [...new Set(qs.map((q) => q.topic))] as Topic[]) {
    const at = quiz.map((q, i) => (q.topic === topic ? i : -1)).filter((i) => i >= 0);
    const ideas = ideasFor(topic).filter((d) => at.some((i) => touches(d, quiz[i])));
    const others = ideasFor(topic).filter((d) => !ideas.includes(d)); // a swap must not bring in something the quiz was not about
    type Mark = { on: boolean[]; wrong: boolean[]; kinds: number };
    const mark = (q: Question): Mark => { const t = truth(q), w = ideas.map((d) => write(d, q)); return { on: ideas.map((d) => touches(d, q)), wrong: w.map((x) => x !== t), kinds: new Set(w).size }; };
    // A short quiz is one mark, so the idea must cost enough on the whole quiz. On a long mixed set only the questions it touches count.
    const whole = at.length <= 12;
    /** How many more wrong answers are needed in all. Dropping an idea from the quiz altogether is not a fix. */
    const lack = (ms: Mark[]) => ideas.reduce((s, _, k) => {
      const on = ms.filter((m) => m.on[k]).length, wrong = ms.filter((m) => m.wrong[k]).length;
      return s + (on ? Math.max(0, Math.floor((whole ? at.length : on) * (1 - passMark) + 1e-9) + 1 - wrong) : 9);
    }, 0);
    /** Small nudge towards numbers the quiz does not use yet, so the new questions do not all look the same. */
    const numbers = (q: Question) => (q.kind === "compare" ? q.nums.map((x) => x.text) : q.text.match(/\d+/g) ?? []);
    const like = (q: Question, i: number) => { const mine = numbers(q); return at.reduce((s, j) => s + (j === i ? 0 : mine.filter((x) => numbers(quiz[j]).includes(x)).length * (done.has(j) ? 2 : 1)), 0); };
    /** The right answer should not always be the first number, or a student could pass by picking the first one every time. */
    const first = (q: Question) => q.kind === "compare" && q.nums.length === 2 && truth(q) === q.nums[0].text;
    const oneSided = (q: Question, i: number) => (q.kind === "compare" ? Math.abs(at.filter((j) => (j === i ? first(q) : first(quiz[j]))).length * 2 - at.length) : 0);
    const done = new Set<number>(), cand = pool(topic, at.map((i) => quiz[i])).map((q) => ({ q, m: mark(q) })).filter((c) => c.m.wrong.some(Boolean) && !others.some((d) => touches(d, c.q)));
    const now = new Map(at.map((i) => [i, mark(quiz[i])]));
    for (let left = lack([...now.values()]); left > 0 && done.size < at.length;) {
      let best: { i: number; c: (typeof cand)[number]; v: number } | null = null;
      for (const i of at) if (!done.has(i)) {
        const rest = at.filter((j) => j !== i).map((j) => now.get(j)!), keep = now.get(i)!.wrong.filter(Boolean).length * .1;
        for (const c of cand) {
          const v = lack([...rest, c.m]) - c.m.kinds * .01 + keep * .1 + like(c.q, i) * .012 + oneSided(c.q, i) * .03;
          if ((!best || v < best.v - 1e-9) && !quiz.some((x) => x.text === c.q.text)) best = { i, c, v };
        }
      }
      if (!best) break;
      const next = lack(at.map((j) => (j === best!.i ? best!.c.m : now.get(j)!))); if (next >= left) break;
      swaps.push({ at: best.i, from: quiz[best.i], to: best.c.q, catches: ideas.filter((_, k) => best!.c.m.wrong[k]).map((d) => d.id) });
      quiz[best.i] = best.c.q; now.set(best.i, best.c.m); done.add(best.i); left = next;
    }
  }
  return { quiz, swaps: swaps.sort((a, b) => a.at - b.at), done: run(quiz, passMark).every((l) => !l.passes) };
}

export interface Fit { idea: Idea | null; same: number; of: number }
/** Which ideas would have written exactly these answers? "null" stands for real understanding. */
export function diagnose(qs: Question[], given: (string | null)[]): Fit[] {
  const out: Fit[] = [];
  for (const topic of [...new Set(qs.map((q) => q.topic))]) {
    const ix = qs.map((q, i) => (q.topic === topic && given[i] ? i : -1)).filter((i) => i >= 0); if (!ix.length) continue;
    const same = (f: (q: Question) => string | null) => ix.filter((i) => f(qs[i]) === given[i]).length;
    out.push({ idea: null, same: same(truth), of: ix.length }, ...ideasFor(topic).map((d) => ({ idea: d, same: same((q) => write(d, q)), of: ix.length })));
  }
  return out.sort((a, b) => b.same / b.of - a.same / a.of);
}

/** The one question whose answer tells the remaining explanations apart best. */
export function askNext(topic: Topic, like: Question[], ideas: (Idea | null)[]): Question | null {
  let best: Question | null = null, bv = 1;
  for (const q of pool(topic, like)) {
    if (like.some((x) => x.text === q.text)) continue;
    const right = truth(q), a = ideas.map((d) => (d ? write(d, q) : right)); const kinds = new Set(a).size;
    const alone = ideas.includes(null) && a.filter((x) => x === right).length === 1 ? .5 : 0;
    if (kinds + alone > bv) { bv = kinds + alone; best = q; }
  }
  return best;
}
