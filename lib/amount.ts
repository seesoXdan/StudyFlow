/** 문제 번호, 쪽수, 강의 수처럼 나눌 수 있는 분량을 읽고 나누는 규칙. */

const UNIT = "번|쪽|페이지|p|강|과|단원|문제|장|개|지문|회";
const RANGE_RE = new RegExp(
  `(\\d+)\\s*(${UNIT})?\\s*[~∼～\\-–]\\s*(?:p\\.?\\s*)?(\\d+)\\s*(${UNIT})?`,
  "i"
);
const COUNT_RE = /(\d+)\s*(문제|쪽|페이지|장|강|개|지문|회)/;

type Amount =
  | { type: "range"; from: number; to: number; unit: string; raw: string }
  | { type: "count"; total: number; unit: string; raw: string };

/** "1~60번", "p.110~125", "6지문"처럼 나눌 수 있는 분량을 읽는다. */
export function readAmount(text: string): Amount | null {
  const range = text.match(RANGE_RE);
  if (range && Number(range[3]) > Number(range[1])) {
    return {
      type: "range",
      from: Number(range[1]),
      to: Number(range[3]),
      unit: range[4] ?? range[2] ?? "",
      raw: range[0],
    };
  }
  const count = text.match(COUNT_RE);
  if (count && Number(count[1]) > 1) {
    return { type: "count", total: Number(count[1]), unit: count[2], raw: count[0] };
  }
  return null;
}

/** 분량을 날수로 고르게 나눈다. 나머지는 앞날에 하나씩 더한다. */
export function evenSizes(total: number, days: number): number[] {
  if (days <= 0) return [];
  const base = Math.floor(total / days);
  const extra = total % days;
  return Array.from({ length: days }, (_, i) => base + (i < extra ? 1 : 0));
}

export interface WorkPart {
  date: string;
  title: string;
  part?: string; // "16~30번"
}

/** 숙제를 날짜별로 나눈다. 분량이 없으면 첫 날짜에 통째로 넣는다. */
export function splitWork(text: string, dates: string[]): WorkPart[] {
  const title = text.trim();
  if (!title || dates.length === 0) return [];
  const amount = readAmount(title);
  if (!amount) return [{ date: dates[0], title }];

  const total = amount.type === "range" ? amount.to - amount.from + 1 : amount.total;
  let next = amount.type === "range" ? amount.from : 0;
  return evenSizes(total, Math.min(dates.length, total)).map((size, i) => {
    let part = `${size}${amount.unit}`;
    if (amount.type === "range") {
      part = rangeLabel(next, next + size - 1, amount.unit);
      next += size;
    }
    return { date: dates[i], title: title.replace(amount.raw, part).trim(), part };
  });
}

/* ----------------------------- 이어서 하기 ----------------------------- */

/** 차례로 셀 때의 이름. "640문제"도 하루치는 "1~10번"으로 적는다. */
const ORDINAL: Record<string, string> = {
  문제: "번", 페이지: "쪽", p: "쪽", P: "쪽", 개: "번째", 지문: "번째 지문",
};
/** 양을 셀 때의 이름. "하루 10번"은 열 번으로 읽혀서 문제로 적는다. */
const COUNTER: Record<string, string> = { 번: "문제", 번째: "개", "번째 지문": "지문" };

export function rangeLabel(from: number, to: number, unit: string): string {
  return from === to ? `${from}${unit}` : `${from}~${to}${unit}`;
}

/** "10문제", "2강". 단어장은 번호로 적어도 "28개"로 센다. */
export function countLabel(n: number, unit: string, title = ""): string {
  if (unit === "번" && /단어|보카|voca/i.test(title)) return `${n}개`;
  return `${n}${COUNTER[unit] ?? unit}`;
}

export interface Span {
  title: string;
  from: number;
  to: number;
  unit: string;
}

/** "수학 문제집 1~640번" → 이름과 처음·끝 번호. 나눌 분량이 없으면 null. */
export function readSpan(text: string): Span | null {
  const amount = readAmount(text);
  if (!amount) return null;
  const at = text.indexOf(amount.raw);
  const head = text.slice(0, at);
  const before = head.replace(/\bp\.?\s*$/i, ""); // "교과서 p.1~320"
  const title = `${before} ${text.slice(at + amount.raw.length)}`
    .replace(/\s+/g, " ")
    .replace(/^[\s,]+|[\s,]+$/g, "");
  const guess = before !== head ? "쪽" : /인강|강의/.test(title) ? "강" : "번";
  const unit = amount.unit ? ORDINAL[amount.unit] ?? amount.unit : guess;
  return amount.type === "range"
    ? { title, from: amount.from, to: amount.to, unit }
    : { title, from: 1, to: amount.total, unit };
}
