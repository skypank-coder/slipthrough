import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/atkinson-hyperlegible-next";
import "./style.css";
import { home } from "./home";
import { ideas, tests } from "./pages";
import { student } from "./student";
const main = document.getElementById("main")!, V: Record<string, [() => HTMLElement, string]> = { "": [home, "Slipthrough"], student: [student, "Check a student"], ideas: [ideas, "The wrong ideas"], tests: [tests, "How it was tested"] };
let first = true;
function go() {
  const k = location.hash.replace(/^#\/?/, ""), [view, title] = V[k] ?? V[""];
  main.replaceChildren(view()); document.title = k && V[k] ? `${title} | Slipthrough` : "Slipthrough: find the wrong ideas that slip through your quiz";
  document.querySelectorAll("nav a").forEach((a) => (a.getAttribute("href") === "#/" + (V[k] ? k : "") ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
  if (!first) { scrollTo(0, 0); main.focus({ preventScroll: true }); } first = false;
}
document.querySelector<HTMLAnchorElement>(".skip")!.addEventListener("click", (e) => { e.preventDefault(); (document.getElementById("tool") ?? main).scrollIntoView(); main.focus({ preventScroll: true }); });
addEventListener("hashchange", go); go();
