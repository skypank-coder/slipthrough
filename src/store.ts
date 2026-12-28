import { parseQuiz, type Question } from "./engine/parse";
import { SAMPLES } from "./samples";
const KEY = "slipthrough-quiz";
let saved: { text?: string; pass?: number } = {};
try { saved = JSON.parse(localStorage.getItem(KEY) ?? "{}"); } catch { /* a blocked or damaged store only means we start fresh */ }
export const state = { text: typeof saved.text === "string" && saved.text.trim() ? saved.text : SAMPLES[0].lines.join("\n"), pass: typeof saved.pass === "number" ? saved.pass : 0.8 };
export function keep() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: the quiz lives until the tab closes */ } }
export const questions = (): Question[] => parseQuiz(state.text).flatMap((p) => (p.ok ? [p.q] : []));
/** Turns a typed answer into the same form the engine writes, so 0.50, .5 and 1/2 all count as one answer. */
export { norm } from "./engine/norm";
