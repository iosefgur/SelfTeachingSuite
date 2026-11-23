/**
 * Small helpers that reproduce Python semantics the ported code depends on
 * (str.strip/split/isspace, regex \w and \s on str patterns, round(), date arithmetic).
 * Keeping them in one place makes the parity rules explicit.
 */

/** Characters for which Python's str.isspace() is true (and which `\s` matches in str regexes). */
export const PY_WS =
  "\t\n\u000b\u000c\r\u001c\u001d\u001e\u001f \u0085        " +
  "         　";
const WS_SET = new Set(PY_WS);
/** Regex character-class body for Python's `\s` (str pattern). */
export const PY_WS_CLASS = "\\t\\n\\u000b\\u000c\\r\\u001c-\\u001f \\u0085\\u00a0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000";
/** Regex character-class body for Python's `\w` (str pattern): letters, numbers, underscore. */
export const PY_WORD_CLASS = "\\p{L}\\p{N}_";

export const isSpace = (ch: string): boolean => WS_SET.has(ch);
const WORD_RE = new RegExp(`^[${PY_WORD_CLASS}]$`, "u");
export const isWordChar = (ch: string): boolean => WORD_RE.test(ch);

/** Python str.strip() with no arguments. */
export function strip(s: string): string {
  const cps = Array.from(s);
  let a = 0;
  let b = cps.length;
  while (a < b && isSpace(cps[a])) a++;
  while (b > a && isSpace(cps[b - 1])) b--;
  return cps.slice(a, b).join("");
}

/** Python str.rstrip(chars). */
export function rstripChars(s: string, chars: string): string {
  const set = new Set(Array.from(chars));
  const cps = Array.from(s);
  let b = cps.length;
  while (b > 0 && set.has(cps[b - 1])) b--;
  return cps.slice(0, b).join("");
}

/** Python str.split() with no arguments (runs of whitespace, no empty strings). */
export function splitWs(s: string): string[] {
  const out: string[] = [];
  let cur = "";
  for (const ch of s) {
    if (isSpace(ch)) {
      if (cur) out.push(cur);
      cur = "";
    } else cur += ch;
  }
  if (cur) out.push(cur);
  return out;
}

/** Python s[:n] (code points, not UTF-16 units). */
export function sliceCp(s: string, n: number): string {
  const cps = Array.from(s);
  return cps.length <= n ? s : cps.slice(0, n).join("");
}

/** Python str.capitalize(). */
export function capitalize(s: string): string {
  const cps = Array.from(s);
  if (!cps.length) return s;
  return cps[0].toUpperCase() + cps.slice(1).join("").toLowerCase();
}

/**
 * Python round(x, ndigits): correctly rounded on the exact binary value, ties to even.
 * Number.prototype.toFixed(100) gives the exact decimal expansion of any double we use here
 * (|x| between ~1e-15 and 1e21), so we round that decimal string by hand.
 */
export function pyRound(x: number, ndigits: number): number {
  if (!Number.isFinite(x) || x === 0) return x;
  if (Math.abs(x) >= 1e21) return x;
  const neg = x < 0;
  const full = Math.abs(x).toFixed(100);
  const [ip, fp] = full.split(".");
  const keep = fp.slice(0, ndigits);
  const rest = fp.slice(ndigits);
  let digits = (ip + keep).split("").map(Number);
  const first = Number(rest[0] ?? "0");
  const tail = rest.slice(1);
  const tailNonZero = /[1-9]/.test(tail);
  let up = false;
  if (first > 5 || (first === 5 && tailNonZero)) up = true;
  else if (first === 5 && !tailNonZero) up = digits[digits.length - 1] % 2 === 1;   // exact tie → even
  if (up) {
    let i = digits.length - 1;
    while (i >= 0) {
      if (digits[i] === 9) {
        digits[i] = 0;
        i--;
      } else {
        digits[i]++;
        break;
      }
    }
    if (i < 0) digits = [1, ...digits];
  }
  const s = digits.join("");
  const intLen = s.length - ndigits;
  const str = ndigits > 0 ? `${s.slice(0, intLen) || "0"}.${s.slice(intLen)}` : s;
  const v = parseFloat(str);
  return neg ? -v : v;
}

/** Python sum() over numbers: left to right, starting at 0. */
export function pySum(xs: Iterable<number>): number {
  let t = 0;
  for (const x of xs) t += x;
  return t;
}

/** Compare strings by code point (Python str ordering). */
export function cmpStr(a: string, b: string): number {
  if (a === b) return 0;
  const A = Array.from(a);
  const B = Array.from(b);
  const n = Math.min(A.length, B.length);
  for (let i = 0; i < n; i++) {
    const d = A[i].codePointAt(0)! - B[i].codePointAt(0)!;
    if (d) return d < 0 ? -1 : 1;
  }
  return A.length - B.length < 0 ? -1 : A.length === B.length ? 0 : 1;
}

/** Compare strings as SQLite's BINARY collation does (UTF-8 bytes == code point order). */
export const cmpSqlText = cmpStr;

// ------------------------------------------------------------------ dates (YYYY-MM-DD, proleptic Gregorian)

const DAY_MS = 86_400_000;

function parseIsoDate(s: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) throw new Error(`Invalid isoformat string: '${s}'`);
  const t = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const d = new Date(t);
  if (d.getUTCMonth() !== Number(m[2]) - 1 || d.getUTCDate() !== Number(m[3])) throw new Error(`day is out of range for month: '${s}'`);
  // Date.UTC maps years 0..99 to 1900..1999; fix it so year 0001..0099 stay as given
  if (Number(m[1]) < 100) d.setUTCFullYear(Number(m[1]));
  return d.getTime();
}

function fmtIsoDate(t: number): string {
  const d = new Date(t);
  const y = String(d.getUTCFullYear()).padStart(4, "0");
  return `${y}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
}

/** date.fromisoformat(s) + timedelta(days=n), as ISO string. */
export function addDays(iso: string, n: number): string {
  return fmtIsoDate(parseIsoDate(iso) + n * DAY_MS);
}

/** (date.fromisoformat(a) - date.fromisoformat(b)).days */
export function daysBetween(a: string, b: string): number {
  return Math.round((parseIsoDate(a) - parseIsoDate(b)) / DAY_MS);
}

/** Validate like date.fromisoformat and return the same string (for comparisons). */
export function isoDate(s: string): string {
  parseIsoDate(s);
  return s;
}

/** Deterministic comparison of tuples of numbers/strings, like Python tuple ordering. */
export function cmpTuple(a: (number | string)[], b: (number | string)[]): number {
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    const x = a[i];
    const y = b[i];
    const d = typeof x === "string" && typeof y === "string" ? cmpStr(x, y) : (x as number) - (y as number);
    if (d) return d < 0 ? -1 : 1;
  }
  return a.length - b.length;
}

/** Python re.sub for the slugify patterns, plus slugify itself (config.slugify). */
export function slugify(name: string): string {
  const notWordSpaceDash = new RegExp(`[^${PY_WORD_CLASS}${PY_WS_CLASS}-]`, "gu");
  const spaceUnderscore = new RegExp(`[${PY_WS_CLASS}_]+`, "gu");
  let s = strip(name).toLowerCase().replace(notWordSpaceDash, "");
  s = s.replace(spaceUnderscore, "-");
  s = s.replace(/^-+/, "").replace(/-+$/, "");
  return s || "student";
}
