import type { Lane } from "./engine/check";
import type { Question } from "./engine/parse";
import { calm, h, wait } from "./dom";

/** One row per wrong idea. A yellow counter hops from question to question. */
export function court(lanes: Lane[], qs: Question[], swapped: Set<number>): { el: HTMLElement; play(): Promise<void> } {
  const rows = lanes.map((l) => {
    const by = new Map(l.cells.map((c) => [c.q, c])), note = h("p", { class: "why", hidden: true, "aria-live": "polite" });
    const squares = qs.map((q, i) => {
      const c = by.get(i); if (!c) return h("li", { class: "sq off", "aria-label": `Question ${i + 1} does not touch this idea` }, String(i + 1));
      const b = h("button", { type: "button", class: "face", "aria-label": `Question ${i + 1}, ${q.text}. ${c.caught ? `Caught. This idea says ${c.says}, the right answer is ${c.right}.` : `Right answer, ${c.right}, for the wrong reason.`}`,
        onclick: () => { const same = note.dataset.q === String(i) && !note.hidden; note.hidden = same; note.dataset.q = String(i);
          note.replaceChildren(h("b", null, `Question ${i + 1}: ${q.text}`), c.caught ? ` This idea writes ${c.says}. The right answer is ${c.right}, so the student is caught.` : ` This idea writes ${c.says}, which is right. You would never know.`); } }, String(i + 1));
      return h("li", { class: `sq ${c.caught ? "no" : "ok"}${swapped.has(i) ? " new" : ""}` }, b);
    });
    const token = h("span", { class: "token", "aria-hidden": "true" });
    const line = h("ol", { class: "squares" }, squares, token);
    const end = h("p", { class: "end" }, h("b", null, `${l.score} of ${l.of}`), l.passes ? "Slips through" : "Caught");
    return { l, squares, token, end, el: h("li", { class: `lane ${l.passes ? "through" : "stopped"}` }, h("div", { class: "who" }, h("h3", null, l.idea.name), h("p", null, `“${l.idea.says}”`)), line, end, note) };
  });
  const el = h("ol", { class: "court", "aria-label": "Wrong ideas and how far each one gets" }, rows.map((r) => r.el));
  const settle = () => { el.classList.remove("running"); rows.forEach((r) => { r.el.classList.add("done"); r.squares.forEach((s) => s.classList.add("seen")); }); };
  return { el, async play() {
    if (calm() || !rows.length) return settle();
    el.classList.add("running");
    await Promise.all(rows.map(async (r, k) => {
      await wait(110 * k); const step = Math.min(230, 1500 / r.squares.length); let x = -34, y = 0;
      r.token.style.opacity = "1";
      for (const s of r.squares) {
        const nx = s.offsetLeft + s.offsetWidth / 2 - 11, ny = s.offsetTop + s.offsetHeight / 2 - 11;
        await r.token.animate([{ transform: `translate(${x}px,${y || ny}px)` }, { transform: `translate(${(x + nx) / 2}px,${ny - 20}px)` }, { transform: `translate(${nx}px,${ny}px)` }], { duration: step, easing: "ease-in-out", fill: "forwards" }).finished.catch(() => {});
        x = nx; y = ny; s.classList.add("seen");
      }
      r.token.style.opacity = "0"; r.el.classList.add("done");
    }));
    settle();
  } };
}
