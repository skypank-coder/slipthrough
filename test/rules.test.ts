import { describe, expect, it } from "vitest";
import { parseLine, type Question } from "../src/engine/parse";
import { columns, idea, truth, write } from "../src/engine/rules";
const q = (s: string): Question => { const p = parseLine(s); if (!p.ok) throw new Error(s + ": " + p.why); return p.q; };
const says = (id: string, s: string) => write(idea(id), q(s));

describe("right answers", () => {
  it.each([["0.45 or 0.6", "0.6"], ["3/8 or 2/5", "2/5"], ["1/2, 5/8, 7/16", "7/16 < 1/2 < 5/8"], ["1/2 + 1/3", "5/6"], ["52 - 38", "14"], ["1003 - 58", "945"], ["-3 + 5", "2"], ["5 - (-2)", "7"], ["-6 × (-2)", "12"],
    ["2 + 3 × 4", "14"], ["10 - 3 + 2", "9"], ["12 ÷ 2 × 3", "18"], ["2 + 3²", "11"], ["2(3 + 4)", "14"], ["20% of 80", "16"], ["-3 or -8", "−3"], ["98 ÷ 2 ÷ 7^2", "1"], ["0.5 or 0.50", "the same"], ["11 1/6 or 9 2/5", "11 1/6"]])("%s", (s, a) => expect(truth(q(s))).toBe(a));
});
describe("wrong ideas answer as their published examples say", () => {
  it.each([
    ["longer", "0.45 or 0.6", "0.45"], ["shorter", "0.3 or 0.45", "0.3"], ["shorter", "0.45 or 0.6", "0.6"], ["backwards", "0.3 or 0.4", "0.3"], ["firsttwo", "4.45 or 4.4502", "the same"], ["zeros", "0.05 or 0.2", "0.05"],
    ["bignum", "3/5 or 5/8", "5/8"], ["bignum", "3/8 or 2/5", "3/8"], ["bigden", "1/9 or 1/4", "1/9"], ["smallden", "1/3 or 3/4", "1/3"], ["gap", "5/6 or 7/8", "the same"],
    ["topsbottoms", "1/2 + 1/3", "2/5"], ["bigbottom", "1/2 + 1/4", "1/2"], ["forgettops", "1/2 + 1/3", "1/3"],
    ["flip", "52 - 38", "26"], ["keep", "52 - 38", "24"], ["zeron", "50 - 24", "34"], ["zerozero", "50 - 24", "30"], ["acrosszero", "502 - 38", "564"],
    ["nosign", "-5 + (-1)", "6"], ["twominus", "-3 - 4", "7"], ["firstsign", "-3 + 5", "−8"], ["stillminus", "5 - (-2)", "3"], ["nosign", "-3 or -8", "−8"],
    ["leftright", "2 + 3 × 4", "20"], ["plusfirst", "10 - 3 + 2", "5"], ["timesfirst", "12 ÷ 2 × 3", "2"], ["powertimes", "3^2 + 1", "7"], ["nobrackets", "2 × (3 + 4)", "10"],
    ["divideby", "20% of 80", "4"], ["justnumber", "20% of 80", "20"], ["onedigit", "5% of 80", "40"],
  ])("%s: %s", (id, s, a) => expect(says(id, s)).toBe(a));
  it("column subtraction without a slip is always right", () => { for (let a = 10; a < 1200; a += 7) for (let b = 1; b < a; b += 13) expect(columns(a, b, "none")).toBe(a - b); });
});
describe("reading questions", () => {
  it.each(["1) Which is bigger, 0.45 or 0.6?", "0.45 vs 0.6", "0.45 __ 0.6", "Circle the larger: 0.45, 0.6"])("%s", (s) => expect(q(s).text).toBe("0.45 or 0.6"));
  it.each(["Explain your thinking", "3 + 4", "1.5 × 2", "what is x", "1/2 of 6 cakes and 3"])("says no to: %s", (s) => expect(parseLine(s).ok).toBe(false));
});
