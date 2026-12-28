import { IDEAS, TOPICS } from "./engine/rules";
import type { Topic } from "./engine/parse";
import book from "../research/results.json";
import sim from "../research/simulation.json";
import { h } from "./dom";

const SOURCES: [string, string, string][] = [
  ["Steinle and Stacey, 2004", "A longitudinal study of students' understanding of decimal notation: an overview and refined results", "https://merga.net.au/wp-content/uploads/DOCS/common/Uploaded%20files/Annual%20Conference%20Proceedings/2004%20Annual%20Conference%20Proceedings/RP652004%20Steinle%20Stacey.pdf"],
  ["Clarke, Roche and Mitchell, 2007", "Year six fraction understanding: a part of the whole story", "https://merga.net.au/wp-content/uploads/DOCS/common/Uploaded%20files/Annual%20Conference%20Proceedings/2007%20Annual%20Conference%20Proceedings/RP152007%20Clarke%20Roche%20Mitchell.pdf"],
  ["Siegler and Lortie-Forgues, 2015", "Conceptual knowledge of fraction arithmetic", "https://doi.org/10.1037/edu0000025"],
  ["Brown and Burton, 1978", "Diagnostic models for procedural bugs in basic mathematical skills", "https://doi.org/10.1207/s15516709cog0202_4"],
  ["Wits Maths Connect", "Documented forms of learner errors when working with integers", "https://www.wits.ac.za/media/wits-university/faculties-and-schools/humanities/wits-school-of-education/documents/maths-connect/learner-errors-in-integers.pdf"],
  ["Tabak, 2019", "6th, 7th and 8th grade students' misconceptions about the order of operations", "https://doi.org/10.12973/ijem.5.3.363"],
  ["Eaves, Attridge and Gilmore, 2025", "Misconceptions of the order of operations and associativity use", "https://doi.org/10.1016/j.learninstruc.2024.102074"],
];
export function ideas(): HTMLElement {
  return h("div", null, h("section", { class: "plainhead wrap" }, h("h1", null, `${IDEAS.length} wrong ideas`), h("p", null, "Each one is a rule a real student could follow. The tool runs it on your questions and marks the result. Most come from published studies. The ones that do not say so.")),
    h("section", { class: "list wrap" }, (Object.keys(TOPICS) as Topic[]).map((t) => h("div", { class: "topic" }, h("h2", null, TOPICS[t]), h("ul", null, IDEAS.filter((d) => d.topic === t).map((d) => h("li", null, h("b", null, d.name), h("span", null, `“${d.says}”`), h("small", null, d.source))))))),
    h("section", { class: "wrap prose" }, h("h2", null, "Where they come from"), h("ul", { class: "src" }, SOURCES.map(([who, what, url]) => h("li", null, h("a", { href: url, rel: "noopener" }, who), `. ${what}.`)))));
}
export function tests(): HTMLElement {
  const s = book.summary, rows = book.rows.filter((r) => r.passing.length), pc = (x: number) => Math.round(x * 100) + "%";
  return h("div", null, h("section", { class: "plainhead wrap" }, h("h1", null, "How it was tested"), h("p", null, "On one real textbook and on simulated students. Not yet in a classroom.")),
    h("section", { class: "wrap prose" },
      h("h2", null, "A real textbook"),
      h("p", null, `I ran every exercise set the tool can read in Fundamentals of Mathematics by Denny Burzynski and Wade Ellis, an open textbook. That is ${s.sets} sets and ${s.questions} questions. At a pass mark of 80%, ${s.withHole} sets would pass a student who follows a wrong rule, and ${s.withFullMarks} of those would give full marks. Swapping ${Math.min(...s.swaps)} to ${Math.max(...s.swaps)} questions closed the hole in all ${s.fixed}.`),
      h("div", { class: "scroll" }, h("table", null, h("thead", null, h("tr", null, h("th", null, "Set"), h("th", null, "Wrong idea that passes"), h("th", null, "Score"), h("th", null, "Swaps"))), h("tbody", null, rows.map((r) => h("tr", null, h("td", null, `${r.section.replace(".0", ".")}, ${r.set}`), h("td", null, r.passing.map((p) => h("div", null, IDEAS.find((d) => d.id === p.id)!.name))), h("td", { class: "num" }, r.passing.map((p) => h("div", null, p.score.replace("/", " of ")))), h("td", null, String(r.swaps))))))),
      h("p", null, "The one that surprised me is Practice Set C in the order of operations lesson. A subtraction never comes before an addition there, and a division never comes before a multiplication. So a student who reads PEMDAS letter by letter gets every question right. The longer exercise list after it does catch them. Most sets in this book are good. The tool is for finding the ones that are not."),
      h("p", null, "An idea counts only if at least one question in the set could show it. The score is out of those questions."),
      h("h2", null, "Simulated students"),
      h("p", null, `Fixing a quiz is only fair if students who understand still pass. I simulated ${sim.each.toLocaleString("en")} students of each kind on the six example quizzes, before and after the fix. Every student makes a random slip on ${pc(sim.slip)} of questions.`),
      h("div", { class: "scroll" }, h("table", null, h("thead", null, h("tr", null, h("th", null, "Students who score 80% or more"), h("th", null, "Old quiz"), h("th", null, "Fixed quiz"))), h("tbody", null, h("tr", null, h("td", null, "Understand it"), h("td", null, pc(sim.understandBefore)), h("td", null, pc(sim.understandAfter))), h("tr", null, h("td", null, "Follow a wrong idea that slipped through"), h("td", null, pc(sim.wrongBefore)), h("td", null, pc(sim.wrongAfter)))))),
      h("p", null, `With the fixed quiz, the student page also named the right idea first for ${pc(sim.namedAfter)} of students with a wrong idea, against ${pc(sim.namedBefore)} with the old one.`),
      h("h2", null, "What it cannot do yet"),
      h("ul", null, h("li", null, "The students here are simulated. Real students mix ideas, change their minds and guess."), h("li", null, `It knows ${IDEAS.length} ideas in seven topics. A quiz that passes the check can still miss an idea that is not on the list.`), h("li", null, "It reads typed number questions. It does not read word problems, diagrams or photos."), h("li", null, "A swapped question can be a little harder. The teacher decides.")),
      h("h2", null, "What comes next"),
      h("p", null, "A small classroom trial: two teachers, one topic, half the class on the old quiz and half on the fixed one, then a two minute talk with each student about how they worked it out. The question is whether the fixed quiz agrees with the talk more often."),
      h("h2", null, "Work this builds on"),
      h("p", null, "Running wrong rules as code goes back to the BUGGY program by Brown and Burton in 1978. ", h("a", { href: "https://arxiv.org/abs/2601.03217", rel: "noopener" }, "MalruleLib"), " does it at large scale to test language models, and ", h("a", { href: "https://programming-journal.org/2024/8/7/", rel: "noopener" }, "conceptual mutation testing"), " uses the idea for programming exercises. Slipthrough points the same idea at the teacher's own quiz.")));
}
