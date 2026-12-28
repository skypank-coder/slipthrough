import type { Question } from "./engine/parse";
import { IDEAS, truth, write } from "./engine/rules";
import { h } from "./dom";
/** For each question: the right answer, and what each wrong answer tells the teacher. */
export function key(qs: Question[]) {
  return qs.map((q) => { const right = truth(q), m = new Map<string, string[]>();
    for (const d of IDEAS) if (d.topic === q.topic) { const a = write(d, q); if (a !== right) m.set(a, [...(m.get(a) ?? []), d.name]); }
    return { q, right, wrong: [...m] }; });
}
export function fillSheet(qs: Question[]) {
  const ask = (q: Question) => (q.kind === "compare" ? (q.nums.length === 2 ? `Which is bigger: ${q.text}?` : `Put in order, smallest first: ${q.text}`) : `${q.text} =`);
  document.getElementById("sheet")!.replaceChildren(
    h("div", { class: "page" }, h("p", { class: "name" }, "Name"), h("ol", null, qs.map((q) => h("li", null, ask(q))))),
    h("div", { class: "page" }, h("h2", null, "Answer key"), h("table", null, h("thead", null, h("tr", null, h("th", null, "Question"), h("th", null, "Right"), h("th", null, "If they wrote this, ask about this idea"))),
      h("tbody", null, key(qs).map((k) => h("tr", null, h("td", null, k.q.text), h("td", null, k.right), h("td", null, k.wrong.map(([a, n]) => h("div", null, h("b", null, a), ": " + n.join(", ")))))))),
      h("p", null, "One wrong answer can be a slip. The same idea on two or more questions is worth a talk.")));
}
