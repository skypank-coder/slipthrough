type Kid = Node | string | null | undefined | false | Kid[];
type Props = Record<string, unknown> & { class?: string };
/** Small element builder. Text always goes in as text, never as HTML. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props?: Props | null, ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v as EventListener);
    else if (k === "class") el.className = String(v);
    else if (k === "value") (el as unknown as HTMLInputElement).value = String(v);
    else el.setAttribute(k, v === true ? "" : String(v));
  }
  const put = (c: Kid): void => { if (Array.isArray(c)) c.forEach(put); else if (c) el.append(c); };
  put(kids); return el;
}
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export const plural = (n: number, one: string, many = one + "s") => `${n} ${n === 1 ? one : many}`;
export const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
