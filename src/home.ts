import { fix, run, untested } from "./engine/check";
import { parseQuiz, type Question } from "./engine/parse";
import { idea } from "./engine/rules";
import { court } from "./court";
import { h, plural } from "./dom";
import { SAMPLES } from "./samples";
import { keep, state } from "./store";
import { fillSheet } from "./sheet";

const MAYA = SAMPLES[0].lines, MAYA_SAYS = ["0.52", "0.87", "0.25", "0.64", "0.91"];

function story(toTool: () => void): HTMLElement {
  const out = h("div", { class: "reveal", "aria-live": "polite" });
  const answer = (yes: boolean) => {
    ask.remove();
    out.append(h("p", { class: "lead" }, yes ? "Most of us would say yes. " : "Good instinct. ", "Ask her one more question."),
      h("div", { class: "extra" }, h("p", { class: "big" }, "0.45 or 0.6"), h("p", null, "Maya picks ", h("b", null, "0.45"), ". “45 is more than 6.”")),
      h("p", { class: "lead" }, "All five right answers came from a wrong rule: longer is bigger. The quiz never noticed."),
      h("button", { type: "button", class: "go", onclick: toTool }, "See which wrong ideas slip through"));
    out.classList.add("open");
  };
  const ask = h("div", { class: "ask" }, h("button", { type: "button", class: "go", onclick: () => answer(true) }, "Yes, she does"), h("button", { type: "button", class: "go plain", onclick: () => answer(false) }, "I'm not sure"));
  return h("section", { class: "story", "aria-labelledby": "t" }, h("div", { class: "wrap" },
    h("h1", { id: "t" }, "Maya got 5 out of 5.", h("br"), "Does she understand decimals?"),
    h("p", { class: "task" }, "Her quiz asked which number is bigger."),
    h("ol", { class: "hop" }, MAYA.map((q, i) => h("li", null, h("span", { class: "q" }, q), h("span", { class: "a" }, MAYA_SAYS[i]), h("span", { class: "tick", role: "img", "aria-label": "Right" }, "✓")))),
    ask, out));
}

export function home(): HTMLElement {
  let swapped = new Set<number>(), old: string | null = null;
  const issues = h("ul", { class: "issues" }), result = h("div", { class: "result", tabindex: "-1" });
  const box = h("textarea", { id: "quiz", rows: 9, spellcheck: "false", value: state.text, oninput: () => { state.text = box.value; keep(); old = null; swapped = new Set(); note.textContent = ""; stale(); } });
  const note = h("p", { class: "from" }, SAMPLES.find((s) => s.lines.join("\n") === state.text)?.note ?? "");
  const pass = h("select", { id: "pass", onchange: () => { state.pass = +pass.value; keep(); check(true); } }, [60, 70, 80, 90, 100].map((p) => h("option", { value: p / 100, selected: Math.abs(state.pass - p / 100) < .001 }, `${p}%`)));
  const stale = () => { result.classList.add("stale"); };
  const load = (text: string, why: string) => { box.value = state.text = text; note.textContent = why; keep(); };

  function check(play: boolean) {
    result.classList.remove("stale");
    const lines = parseQuiz(state.text), qs: Question[] = lines.flatMap((p) => (p.ok ? [p.q] : []));
    issues.replaceChildren(...lines.flatMap((p) => (p.ok ? [] : [h("li", null, h("b", null, p.text.length > 60 ? p.text.slice(0, 60) + "…" : p.text), " " + p.why)])));
    if (!qs.length) { result.replaceChildren(h("div", { class: "empty" }, h("h2", null, "Nothing to check yet"), h("p", null, "Type one question on each line, like 0.45 or 0.6. You can also pick one of the example quizzes."))); return; }
    const lanes = run(qs, state.pass).sort((a, b) => +b.passes - +a.passes || b.score / b.of - a.score / a.of), n = lanes.filter((l) => l.passes).length, left = untested(qs);
    const c = court(lanes, qs, swapped);
    const actions = h("div", { class: "actions" });
    if (n) actions.append(h("button", { type: "button", class: "go", onclick: mend }, "Fix this quiz"));
    if (old !== null) actions.append(h("button", { type: "button", class: "go plain", onclick: () => { load(old!, ""); old = null; swapped = new Set(); check(true); } }, "Put my old quiz back"));
    actions.append(h("button", { type: "button", class: "go plain", onclick: () => { fillSheet(qs); print(); } }, "Print quiz and answer key"));
    const head = n ? `${n} of ${plural(lanes.length, "wrong idea")} ${n === 1 ? "slips" : "slip"} through this quiz.` : `No wrong idea on the list slips through this quiz.`;
    result.replaceChildren(h("h2", null, head),
      h("p", { class: "sub" }, n ? `A student could score ${Math.round(state.pass * 100)}% or more and still believe it.` : "A student who understands still gets full marks. A student with one of these ideas does not.", " Pick a square to see why."),
      swaps ? swaps : "", c.el,
      left.length ? h("p", { class: "left" }, h("b", null, "Not tested by these questions: "), left.map((d) => d.name).join(", ") + ".") : "", actions);
    if (play) void c.play(); else { let done = false; const io = new IntersectionObserver((e) => { if (e[0].isIntersecting && !done) { done = true; io.disconnect(); void c.play(); } }, { threshold: .2 }); io.observe(c.el); }
  }
  let swaps: HTMLElement | null = null;
  function mend() {
    const lines = parseQuiz(state.text), qs = lines.flatMap((p) => (p.ok ? [p.q] : [])), f = fix(qs, state.pass);
    old = state.text; swapped = new Set(f.swaps.map((s) => s.at));
    swaps = h("div", { class: "swaps" }, h("h3", null, f.done ? `${plural(f.swaps.length, "question")} changed. The rest is yours.` : `${plural(f.swaps.length, "question")} changed, but some ideas still slip through. Add a question or two and check again.`),
      h("ul", null, f.swaps.map((s) => h("li", null, h("s", null, s.from.text), h("ins", null, s.to.text), h("span", null, "Catches: " + s.catches.map((c) => idea(c).name.toLowerCase()).join(", "))))));
    load(f.quiz.map((q) => q.text).join("\n"), "Changed questions are underlined in yellow on the court."); check(true); swaps = null; result.focus({ preventScroll: true }); result.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  const tool = h("section", { class: "tool wrap", id: "tool", "aria-label": "Check a quiz" },
    h("div", { class: "side" }, h("h2", null, "Your quiz"), h("label", { for: "quiz" }, "One question on each line"), box, note, issues,
      h("div", { class: "row" }, h("label", { for: "pass" }, "Pass mark"), pass, h("button", { type: "button", class: "go", onclick: () => { check(true); result.scrollIntoView({ behavior: "smooth", block: "start" }); } }, "Check this quiz")),
      h("p", { class: "try" }, "Or try one of these"), h("div", { class: "chips" }, SAMPLES.map((s) => h("button", { type: "button", onclick: () => { load(s.lines.join("\n"), s.note); old = null; swapped = new Set(); check(true); } }, s.name))),
      h("details", null, h("summary", null, "What can I type?"), h("p", null, "0.45 or 0.6, 3/8 or 2/5, −3 or −8, 1/2 + 1/3, 52 − 38, 5 − (−2), 2 + 3 × 4², 20% of 80. Words around the numbers are fine."))),
    result);
  check(false);
  return h("div", null, story(() => { load(MAYA.join("\n"), SAMPLES[0].note); old = null; swapped = new Set(); check(false); tool.scrollIntoView({ behavior: "smooth", block: "start" }); }), tool);
}
