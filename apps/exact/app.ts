import type { Answer, Result, Sources } from './app.contract.d.ts';

export const grants = '';

const MERCHANTS = [
  'Swiggy', 'Zomato', 'BigBasket', 'Amazon', 'Flipkart', 'Uber', 'Ola', 'IRCTC', 'Airtel', 'Jio',
  'BESCOM', 'Netflix', 'Spotify', 'Apollo', 'Decathlon', 'Croma', 'Blinkit', 'Zepto', 'MakeMyTrip', 'PVR',
];
const CATEGORIES = ['Food', 'Groceries', 'Shopping', 'Travel', 'Bills', 'Health', 'Fun', 'Transfer'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

interface Tx {
  id: string;
  income: boolean;
  review: boolean;
  merchant: string;
  mark: string;
  meta: string;
  amount: string;
}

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

function make(i: number): Tx {
  const income = i % 9 === 4;
  const merchant = income ? 'Salary credit' : MERCHANTS[(i * 7) % 20]!;
  const category = income ? 'Income' : CATEGORIES[(i * 5) % 8]!;
  const rupees = income ? 20000 + ((i * 7919) % 60000) : 40 + ((i * 7919) % 4960);
  const day = 28 - (Math.floor(i / 6) % 28);
  const month = MONTHS[11 - (Math.floor(i / 168) % 12)]!;
  return {
    id: `tx-${i}`,
    income,
    review: i % 13 === 6,
    merchant,
    mark: merchant[0]!,
    meta: `${category} · ${day} ${month}`,
    amount: `${income ? '+' : '−'}${inr(rupees)}`,
  };
}


const sources: Sources = {
  transactions: (): Result<'transactions'> => Array.from({ length: 10000 }, (_, i) => make(i)),
  marker: ([name]): Result<'marker'> => {
    console.log(`SALDOABENCH ${name}`);
    return { ok: true };
  },
};
export const answer: Answer = (source, args, store, storage, native) => sources[source](args, store, storage, native);
