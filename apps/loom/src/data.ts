const MERCHANTS = [
  'Swiggy', 'Zomato', 'BigBasket', 'Amazon', 'Flipkart', 'Uber', 'Ola', 'IRCTC', 'Airtel', 'Jio',
  'BESCOM', 'Netflix', 'Spotify', 'Apollo', 'Decathlon', 'Croma', 'Blinkit', 'Zepto', 'MakeMyTrip', 'PVR',
];
const CATEGORIES = ['Food', 'Groceries', 'Shopping', 'Travel', 'Bills', 'Health', 'Fun', 'Transfer'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export interface Tx {
  id: number;
  income: boolean;
  review: boolean;
  merchant: string;
  mark: string;
  meta: string;
  amount: string;
}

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

function make(i: number): Tx {
  const income = i % 9 === 4;
  const merchant = income ? 'Salary credit' : MERCHANTS[(i * 7) % 20]!;
  const category = income ? 'Income' : CATEGORIES[(i * 5) % 8]!;
  const rupees = income ? 20000 + ((i * 7919) % 60000) : 40 + ((i * 7919) % 4960);
  const day = 28 - (Math.floor(i / 6) % 28);
  const month = MONTHS[11 - (Math.floor(i / 168) % 12)]!;
  return {
    id: i,
    income,
    review: i % 13 === 6,
    merchant,
    mark: merchant[0]!,
    meta: `${category} · ${day} ${month}`,
    amount: `${income ? '+' : '−'}${inr(rupees)}`,
  };
}

export const TRANSACTIONS: Tx[] = [];
for (let i = 0; i < 10000; i++) TRANSACTIONS.push(make(i));

export const FILTERS = ['All', 'Income', 'Spending', 'Review'];
export function filtered(f: number): Tx[] {
  if (f === 1) return TRANSACTIONS.filter(t => t.income);
  if (f === 2) return TRANSACTIONS.filter(t => !t.income);
  if (f === 3) return TRANSACTIONS.filter(t => t.review);
  return TRANSACTIONS;
}

export const RANGES = ['1M', '3M', '6M', '1Y'];
export const chart = (range: number, j: number) => 24 + ((j * 37 + range * 53) % 60) + j;
export const BARS = Array.from({ length: 48 }, (_, j) => j);
export const SPEND: [string, string, `${number}%`][] = [
  ['Food', '₹18,240', '82%'],
  ['Groceries', '₹14,310', '64%'],
  ['Shopping', '₹11,480', '51%'],
  ['Bills', '₹8,560', '38%'],
  ['Travel', '₹4,930', '22%'],
];
