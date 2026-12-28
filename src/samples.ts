export interface Sample { id: string; name: string; note: string; lines: string[] }
const BOOK = "From Fundamentals of Mathematics by Burzynski and Ellis, CC BY";
export const SAMPLES: Sample[] = [
  { id: "maya", name: "Maya's decimals", note: "The quiz from the story above.", lines: ["0.3 or 0.52", "0.87 or 0.6", "0.1 or 0.25", "0.64 or 0.5", "0.4 or 0.91"] },
  { id: "order", name: "Order of operations", note: `${BOOK}. Section 3.2, Practice Set C, first six questions.`, lines: ["8 + (32 − 7)", "(34 + 18 − 2 × 3) + 11", "8(10) + 4(2 + 3) − (20 + 3 × 15 + 40 − 5)", "5 × 8 + 4² − 2²", "4(6² − 3³) ÷ (4² − 4)", "(8 + 9 × 3) ÷ 7 + 5 × (8 ÷ 4 + 7 + 3 × 5)"] },
  { id: "fractions", name: "Comparing fractions", note: `${BOOK}. Section 5.4, first four exercises.`, lines: ["3/5 or 5/8", "1/6 or 2/7", "3/4 or 5/6", "7/9 or 11/12"] },
  { id: "negatives", name: "Negative numbers", note: `${BOOK}. Section 10.4, the five questions in Practice Set A with whole numbers or decimals and a minus sign.`, lines: ["(−4) + (−8)", "(−36) + (−9)", "−14 + (−20)", "−2.8 + (−4.6)", "0 + (−16)"] },
  { id: "subtraction", name: "Subtraction", note: "A quiz with no borrowing in it.", lines: ["58 − 23", "67 − 41", "89 − 35", "76 − 52", "95 − 60"] },
  { id: "percent", name: "Percentages", note: "A quiz that leans on 10% and 100.", lines: ["10% of 80", "10% of 50", "50% of 100", "10% of 200", "20% of 100"] },
];
