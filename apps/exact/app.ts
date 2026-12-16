import { mark } from "local/benchlog";
// SPEC2.md, Data: the same generator as apps/reactnative/src/data.ts, as flat list items for app.contract.
type Item = { kind: string; key: string; title: string; total: string; review: boolean; first: boolean; last: boolean;
  initials: string; merchant: string; meta: string; amount: string; income: boolean; anchor: string };

export const grants = '';

const MERCHANTS = [
  'Swiggy', 'Zomato', 'BigBasket', 'Amazon', 'Flipkart', 'Uber', 'Ola', 'IRCTC', 'Airtel', 'Jio',
  'BESCOM', 'Netflix', 'Spotify', 'Apollo', 'Decathlon', 'Croma', 'Blinkit', 'Zepto', 'MakeMyTrip', 'PVR',
];
/** Exact refuses dynamic indexing (xs[i]) and its type check has no es2022 Array.at, so element reads go through slice. */
const pick = <T>(xs: T[], i: number): T => xs.slice(i, i + 1)[0]!;
const CATEGORIES = ['Food and dining', 'Groceries', 'Shopping', 'Transport', 'Bills', 'Health', 'Entertainment', 'Transfers'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const COUNT = 10000;

function inr(value: number): string {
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
const signed = (v: number) => `${v < 0 ? '−' : '+'}${inr(Math.abs(v))}`;

interface Tx { income: boolean; review: boolean; merchant: string; initials: string; meta: string; amount: string; value: number; search: string }

function make(i: number): Tx {
  const income = i % 9 === 4, review = i % 13 === 6;
  const merchant = income ? 'Salary credit' : pick(MERCHANTS, (i * 7) % 20);
  const category = income ? 'Income' : pick(CATEGORIES, (i * 5) % 8);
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

let txs: Tx[] | undefined;
const transactions = () => (txs ??= Array.from({ length: COUNT }, (_, i) => make(i)));

function dayLabel(g: number): string {
  if (g === 0) return 'Today';
  if (g === 1) return 'Yesterday';
  return `${28 - (g % 28)} ${pick(MONTHS, 11 - (Math.floor(g / 28) % 12))}`;
}

const passes = (t: Tx, f: number) => (f === 1 ? !t.income : f === 2 ? t.income : f === 3 ? t.review : true);

const blank = { title: '', total: '', review: false, first: false, last: false, initials: '', merchant: '', meta: '', amount: '', income: false, anchor: '' };

function buildItems(filter: number, query: string): Item[] {
  const tx = transactions();
  const q = query.trim().toLowerCase();
  const items: Item[] = [];
  const card = (ids: number[], review: boolean, prefix: string) =>
    ids.forEach((id, j) => {
      const t = pick(tx, id);
      items.push({ ...blank, kind: 'row', key: `${prefix}${id}`, review, first: j === 0, last: j === ids.length - 1,
        initials: t.initials, merchant: t.merchant, meta: t.meta, amount: t.amount, income: t.income });
    });
  if (filter === 0 && q === '') {
    items.push({ ...blank, kind: 'summary', key: 'summary' });
    items.push({ ...blank, kind: 'header', key: 'review', title: 'To review', total: '2', review: true });
    card([6, 19], true, 'r');
  }
  for (let g = 0; g * 6 < COUNT; g++) {
    const ids: number[] = [];
    let total = 0;
    for (let i = g * 6; i < g * 6 + 6 && i < COUNT; i++) {
      const t = pick(tx, i);
      if (!passes(t, filter) || (q !== '' && !t.search.includes(q))) continue;
      ids.push(i);
      total += t.value;
    }
    if (ids.length === 0) continue;
    items.push({ ...blank, kind: 'header', key: `g${g}`, title: dayLabel(g), total: signed(total) });
    card(ids, false, 't');
  }
  if (items[0]) items[0].anchor = 'activity-top';
  return items;
}

export { buildItems };

/** Benchmark marker: modules/benchlog writes "SALDOABENCH <name>" to logcat / the unified log. */
export async function marker(name: string) {
  await mark({ name });
  return { ok: true };
}
