// Exact fractions, so 0.1 + 0.2 is really 0.3 and 1/3 stays 1/3.
export interface Rat { n: number; d: number }
const gcd = (a: number, b: number): number => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
export const rat = (n: number, d = 1): Rat => { if (d < 0) { n = -n; d = -d; } const g = gcd(n, d); return { n: n / g, d: d / g }; };
export const add = (a: Rat, b: Rat) => rat(a.n * b.d + b.n * a.d, a.d * b.d);
export const sub = (a: Rat, b: Rat) => rat(a.n * b.d - b.n * a.d, a.d * b.d);
export const mul = (a: Rat, b: Rat) => rat(a.n * b.n, a.d * b.d);
export const div = (a: Rat, b: Rat): Rat | null => (b.n === 0 ? null : rat(a.n * b.d, a.d * b.n));
export const cmp = (a: Rat, b: Rat) => Math.sign(a.n * b.d - b.n * a.d);
export const eq = (a: Rat, b: Rat) => a.n === b.n && a.d === b.d;
export const abs = (a: Rat) => rat(Math.abs(a.n), a.d);
export const neg = (a: Rat) => rat(-a.n, a.d);
export const lcm = (a: number, b: number) => Math.abs(a * b) / gcd(a, b);

/** Shows whole numbers and short decimals as decimals, everything else as a fraction. */
export function show(r: Rat): string {
  const m = r.n < 0 ? "−" : "", n = Math.abs(r.n);
  if (r.d === 1) return m + n;
  let d = r.d; while (d % 2 === 0) d /= 2; while (d % 5 === 0) d /= 5;
  if (d === 1) { const s = String(+(n / r.d).toFixed(6)); if (s.length <= 7) return m + s; }
  return `${m}${n}/${r.d}`;
}

/** A number as it was written: 0.50 and 0.5 are equal in value but not in looks. */
export interface Written { text: string; val: Rat; neg: boolean; whole: number; digits: string; frac: { n: number; d: number } | null }
export function readNumber(raw: string): Written | null {
  const t = raw.trim().replace(/[−–]/g, "-").replace(/(\d),(?=\d{3}\b)/g, "$1");
  let m = /^\(?(-?)\s*(\d+)\)?$/.exec(t);
  if (m) return mk(m[1], +m[2], "", null);
  m = /^\(?(-?)\s*(\d*)\.(\d+)\)?$/.exec(t);
  if (m) return mk(m[1], +(m[2] || 0), m[3], null);
  m = /^\(?(-?)\s*(?:(\d+)\s+)?(\d+)\/(\d+)\)?$/.exec(t);
  if (m && +m[4] !== 0) return mk(m[1], +(m[2] || 0), "", { n: +m[3], d: +m[4] });
  return null;
  function mk(s: string, whole: number, digits: string, frac: Written["frac"]): Written {
    let v = rat(whole);
    if (digits) v = add(v, rat(+digits, 10 ** digits.length));
    if (frac) v = add(v, rat(frac.n, frac.d));
    const text = (s ? "−" : "") + (frac ? (whole ? whole + " " : "") + frac.n + "/" + frac.d : digits ? whole + "." + digits : String(whole));
    return { text, val: s ? neg(v) : v, neg: !!s, whole, digits, frac };
  }
}
