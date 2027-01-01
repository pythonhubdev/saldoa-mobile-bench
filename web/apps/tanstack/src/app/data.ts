// SPEC2.md, Data.
const MERCHANTS = [
  'Swiggy', 'Zomato', 'BigBasket', 'Amazon', 'Flipkart', 'Uber', 'Ola', 'IRCTC', 'Airtel', 'Jio',
  'BESCOM', 'Netflix', 'Spotify', 'Apollo', 'Decathlon', 'Croma', 'Blinkit', 'Zepto', 'MakeMyTrip', 'PVR',
];
const CATEGORIES = ['Food and dining', 'Groceries', 'Shopping', 'Transport', 'Bills', 'Health', 'Entertainment', 'Transfers'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const COUNT = 10000;

export function inr(value: number): string {
  const s = String(value);
  if (s.length <= 3) return `₹${s}`;
  let head = s.slice(0, -3);
  let out = s.slice(-3);
  while (head.length > 2) {
    out = `${head.slice(-2)},${out}`;
    head = head.slice(0, -2);
  }
  return `₹${head},${out}`;
}

export const signed = (v: number) => `${v < 0 ? '−' : '+'}${inr(Math.abs(v))}`;

export interface Tx {
  income: boolean;
  review: boolean;
  merchant: string;
  initials: string;
  meta: string;
  amount: string;
  value: number;
  search: string;
}

function make(i: number): Tx {
  const income = i % 9 === 4, review = i % 13 === 6;
  const merchant = income ? 'Salary credit' : MERCHANTS[(i * 7) % 20];
  const category = income ? 'Income' : CATEGORIES[(i * 5) % 8];
  const value = income ? 20000 + ((i * 7919) % 60000) : -(40 + ((i * 7919) % 4960));
  const time = `${1 + ((i * 5) % 12)}:${String((i * 17) % 60).padStart(2, '0')} ${i % 2 === 0 ? 'pm' : 'am'}`;
  return {
    income, review, merchant, value,
    initials: merchant.slice(0, 2).toUpperCase(),
    meta: review ? `Needs a category · ${time}` : `${category} · ${time}`,
    amount: signed(value),
    search: `${merchant.toLowerCase()}\n${category.toLowerCase()}`,
  };
}

export const TRANSACTIONS: Tx[] = Array.from({ length: COUNT }, (_, i) => make(i));

export function dayLabel(g: number): string {
  if (g === 0) return 'Today';
  if (g === 1) return 'Yesterday';
  return `${28 - (g % 28)} ${MONTHS[11 - (Math.floor(g / 28) % 12)]}`;
}

export const FILTERS = ['All', 'Money out', 'Money in', 'To review · 769'];

const passes = (t: Tx, f: number) => (f === 1 ? !t.income : f === 2 ? t.income : f === 3 ? t.review : true);

// List items: kind, then the card position for rows.
export type Item =
  | { kind: 'summary'; key: string }
  | { kind: 'header'; key: string; title: string; total: string; review: boolean }
  | { kind: 'row'; key: string; tx: Tx; first: boolean; last: boolean; review: boolean };

export const HEIGHT = { summary: 62, header: 52, row: 65 };
export const itemHeight = (it: Item) => (it.kind === 'row' ? HEIGHT.row + (it.last ? 1 : 0) : HEIGHT[it.kind]);

export function buildItems(filter: number, query: string): Item[] {
  const q = query.trim().toLowerCase();
  const items: Item[] = [];
  const card = (ids: number[], review: boolean, prefix: string) =>
    ids.forEach((id, j) =>
      items.push({ kind: 'row', key: `${prefix}${id}`, tx: TRANSACTIONS[id], first: j === 0, last: j === ids.length - 1, review }),
    );
  if (filter === 0 && q === '') {
    items.push({ kind: 'summary', key: 'summary' });
    items.push({ kind: 'header', key: 'review', title: 'To review', total: '2', review: true });
    card([6, 19], true, 'r');
  }
  for (let g = 0; g * 6 < COUNT; g++) {
    const ids: number[] = [];
    let total = 0;
    for (let i = g * 6; i < g * 6 + 6 && i < COUNT; i++) {
      const t = TRANSACTIONS[i];
      if (!passes(t, filter) || (q !== '' && !t.search.includes(q))) continue;
      ids.push(i);
      total += t.value;
    }
    if (ids.length === 0) continue;
    items.push({ kind: 'header', key: `g${g}`, title: dayLabel(g), total: signed(total), review: false });
    card(ids, false, 't');
  }
  return items;
}

/** Offsets for getItemLayout: every item has a fixed height. */
export function offsets(items: Item[]): Float64Array {
  const o = new Float64Array(items.length + 1);
  for (let i = 0; i < items.length; i++) o[i + 1] = o[i] + itemHeight(items[i]);
  return o;
}
