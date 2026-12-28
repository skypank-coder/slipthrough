import { askNext, diagnose } from "./engine/check";
import type { Question } from "./engine/parse";
import { truth, write, type Idea } from "./engine/rules";
import { h, plural } from "./dom";
import { norm, questions } from "./store";

export function student(): HTMLElement {
  const qs = questions(), given: (string | null)[] = qs.map(() => null), out = h("div", { class: "result", tabindex: "-1", "aria-live": "polite" });
  if (!qs.length) return h("section", { class: "wrap tool" }, h("div", { class: "empty" }, h("h1", null, "Check a student"), h("p", null, "This page uses the quiz from the first page. It has no questions the tool can read yet."), h("a", { class: "go", href: "#/" }, "Go to the quiz")));
  const form = h("form", { onsubmit: (e: Event) => { e.preventDefault(); show(); } });
  const draw = () => form.replaceChildren(h("ol", { class: "answers" }, qs.map((q, i) => h("li", null, field(q, i)))),
    h("div", { class: "actions" }, h("button", { class: "go" }, "Read these answers"), h("button", { type: "button", class: "go plain", onclick: () => { qs.forEach((q, i) => (given[i] = truth(q))); draw(); show(); } }, "Fill in full marks"), h("button", { type: "button", class: "go plain", onclick: () => { given.fill(null); draw(); out.replaceChildren(hint()); } }, "Clear")));
  function field(q: Question, i: number) {
    if (q.kind === "compare" && q.nums.length === 2) return h("fieldset", null, h("legend", null, `Which is bigger: ${q.text}?`), [q.nums[0].text, q.nums[1].text, "the same"].map((v, k) => h("label", null, h("input", { type: "radio", name: `q${i}`, id: `q${i}-${k}`, checked: given[i] === v, onchange: () => { given[i] = v; } }), v)));
    const id = `q${i}`; return h("div", { class: "typed" }, h("label", { for: id }, q.kind === "compare" ? `Smallest first: ${q.text}` : `${q.text} =`), h("input", { id, inputmode: "text", autocomplete: "off", value: given[i] ?? "", oninput: (e: Event) => { given[i] = norm(q, (e.target as HTMLInputElement).value); } }));
  }
  const hint = () => h("p", { class: "sub" }, "Put in what one student wrote. The tool looks for a single idea that would produce the same answers, right ones included.");
  function show() {
    const n = given.filter(Boolean).length; if (!n) { out.replaceChildren(h("h2", null, "No answers yet"), hint()); return; }
    const right = qs.filter((q, i) => given[i] && given[i] === truth(q)).length, fits = diagnose(qs, given), parts: HTMLElement[] = [];
    for (const topic of new Set(qs.map((q) => q.topic))) {
      const mine = fits.filter((f) => (f.idea ? f.idea.topic === topic : true)), like = qs.filter((q) => q.topic === topic), ix = qs.map((q, i) => (q.topic === topic && given[i] ? i : -1)).filter((i) => i >= 0); if (!ix.length) continue;
      const good = ix.filter((i) => given[i] === truth(qs[i])).length;
      const full = mine.filter((f) => f.idea && f.same === f.of).map((f) => f.idea!) as Idea[], near = mine.filter((f) => f.idea && f.same < f.of && f.same / f.of >= .75 && f.same > good);
      if (good === ix.length) {
        parts.push(h("p", { class: "lead" }, `All ${ix.length} right. That fits a student who understands.`), full.length ? h("p", null, "It fits these wrong ideas just as well:") : h("p", null, "No wrong idea on the list would give these same answers. That is a much stronger full mark."), h("ul", { class: "fits" }, full.map(line)));
        if (full.length) parts.push(next(topic, like, [null, ...full]));
      } else if (full.length) { parts.push(h("p", { class: "lead" }, full.length === 1 ? "One idea explains every answer." : "These ideas explain every answer."), h("ul", { class: "fits" }, full.map(line))); if (full.length > 1) parts.push(next(topic, like, full)); }
      else if (near.length) parts.push(h("p", { class: "lead" }, `Closest match: ${near[0].same} of ${near[0].of} answers.`), h("ul", { class: "fits" }, line(near[0].idea!)), h("p", null, "The answer that does not match may be a slip."));
      else parts.push(h("p", { class: "lead" }, "No single idea on the list explains these answers."), h("p", null, "They may be slips, or an idea the tool does not know. Ask the student to talk you through one."));
    }
    out.replaceChildren(h("h2", null, `${right} of ${plural(n, "answer")} right`), ...parts); out.focus({ preventScroll: true }); if (innerWidth < 900) out.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  const line = (d: Idea) => h("li", null, h("b", null, d.name), h("span", null, `“${d.says}”`));
  function next(topic: Question["topic"], like: Question[], ideas: (Idea | null)[]) {
    const q = askNext(topic, like, ideas); if (!q) return h("p", null, "The tool has no single question that tells these apart.");
    const m = new Map<string, string[]>(); for (const d of ideas) { const a = d ? write(d, q) : truth(q); m.set(a, [...(m.get(a) ?? []), d ? d.name : "Understands it"]); }
    return h("div", { class: "next" }, h("h3", null, "Ask one more question"), h("p", { class: "big" }, q.text), h("dl", null, [...m].map(([a, who]) => h("div", null, h("dt", null, `If they say ${a}`), h("dd", null, who.join(", "))))));
  }
  draw(); out.append(hint());
  return h("div", null, h("section", { class: "plainhead wrap" }, h("h1", null, "Check a student"), h("p", null, "Same quiz, one student. The pattern in the answers says more than the score.")), h("section", { class: "tool wrap" }, h("div", { class: "side" }, h("h2", null, "What they wrote"), form), out));
}
