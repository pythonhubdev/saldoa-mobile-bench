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
  filters: number; // one bit per filter it passes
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
    filters: 1 | (income ? 4 : 2) | (review ? 8 : 0),
  };
}

export const TRANSACTIONS: Tx[] = Array.from({ length: COUNT }, (_, i) => make(i));

export function dayLabel(g: number): string {
  if (g === 0) return 'Today';
  if (g === 1) return 'Yesterday';
  return `${28 - (g % 28)} ${MONTHS[11 - (Math.floor(g / 28) % 12)]}`;
}

export const FILTERS = ['All', 'Money out', 'Money in', 'To review · 769'];

// List items: kind, then the card position for rows. Keys are numbers and a header's text is made when it shows, so a
// rebuild of 10,000 rows makes no strings. A row's key is its number, a group's follows the rows and the first four items'
// follow the groups: One keeps a list on its fast path only while every key is a whole number from 0 to 65,535.
export type Item =
  | { kind: 'summary'; key: number }
  | { kind: 'header'; key: number; group: number; total: number }
  | { kind: 'row'; key: number; tx: Tx; first: boolean; last: boolean; review: boolean };
export const REVIEW = -1; // the To review group
const TOP = COUNT + Math.ceil(COUNT / 6);

export const HEIGHT = { summary: 62, header: 52, row: 65 };
export const itemHeight = (it: Item) => (it.kind === 'row' ? HEIGHT.row + (it.last ? 1 : 0) : HEIGHT[it.kind]);

export function buildItems(filter: number, query: string): Item[] {
  const q = query.trim().toLowerCase();
  const items: Item[] = [];
  if (filter === 0 && q === '') {
    items.push(
      { kind: 'summary', key: TOP },
      { kind: 'header', key: TOP + 1, group: REVIEW, total: 2 },
      { kind: 'row', key: TOP + 2, tx: TRANSACTIONS[6], first: true, last: false, review: true },
      { kind: 'row', key: TOP + 3, tx: TRANSACTIONS[19], first: false, last: true, review: true },
    );
  }
  const bit = 1 << filter;
  for (let start = 0, group = 0; start < COUNT; start += 6, group++) {
    let header: Extract<Item, { kind: 'header' }> | undefined, row: Extract<Item, { kind: 'row' }> | undefined;
    for (let i = start; i < start + 6 && i < COUNT; i++) {
      const tx = TRANSACTIONS[i];
      if ((tx.filters & bit) === 0 || (q !== '' && !tx.search.includes(q))) continue;
      const first = header === undefined;
      if (!header) items.push((header = { kind: 'header', key: COUNT + group, group, total: 0 }));
      header.total += tx.value;
      items.push((row = { kind: 'row', key: i, tx, first, last: false, review: false }));
    }
    if (row) row.last = true;
  }
  return items;
}

/** Offsets for getItemLayout: every item has a fixed height. */
export function offsets(items: Item[]): Float64Array {
  const o = new Float64Array(items.length + 1);
  for (let i = 0; i < items.length; i++) o[i + 1] = o[i] + itemHeight(items[i]);
  return o;
}
